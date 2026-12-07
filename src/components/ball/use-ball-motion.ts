import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import {
  useFrameCallback,
  type FrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { applyMotion, motionDuration, type BallMotion } from './motions';
import { copyPose, restingPose, type BallPose } from './pose';

interface RunningMotion {
  id: number;
  motion: BallMotion;
}

export interface BallMotionControls {
  /** Starts from wherever the ball is now, replacing any running motion. */
  play: (motion: BallMotion, onDone?: () => void) => void;
  stop: () => void;
  place: (pose: BallPose) => void;
}

/**
 * A UI-thread frame callback writes the pose only while a motion runs and the screen is focused.
 * Reduce Motion: a motion jumps to its end, and the sway stays still.
 */
export function useBallMotion(initial: BallPose): [SharedValue<BallPose>, BallMotionControls] {
  const pose = useSharedValue<BallPose>(initial);
  const running = useSharedValue<RunningMotion | null>(null);
  const start = useSharedValue<BallPose>(restingPose(0, 0, 0));
  const startedAt = useSharedValue(-1);
  const focused = useIsFocused();
  const reduced = useReducedMotion();

  const current = useRef<{ id: number; onDone?: () => void } | null>(null);
  const nextId = useRef(1);

  // `ended` is made before the frame callback it switches off, so it reaches it through a ref.
  const frameRef = useRef<FrameCallback | null>(null);

  const ended = useCallback((id: number) => {
    if (current.current?.id !== id) return;
    const { onDone } = current.current;
    current.current = null;
    frameRef.current?.setActive(false);
    onDone?.();
  }, []);

  const frame = useFrameCallback((info) => {
    'worklet';
    const run = running.get();
    if (!run) return;
    if (startedAt.get() < 0) {
      startedAt.set(info.timestamp);
      copyPose(pose.get(), start.get());
    }
    const t = (info.timestamp - startedAt.get()) / 1000;
    const done = applyMotion(run.motion, t, start.get(), pose.get());
    // Written in place, so the canvas must be told it changed.
    pose.modify();
    if (done) {
      running.set(null);
      scheduleOnRN(ended, run.id);
    }
  }, false);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  useEffect(() => {
    frame.setActive(focused && current.current !== null);
  }, [focused, frame]);

  const play = useCallback(
    (motion: BallMotion, onDone?: () => void) => {
      const id = nextId.current++;
      const previous = current.current;
      current.current = { id, onDone };
      if (previous) previous.onDone = undefined;
      if (reduced) {
        running.set(null);
        frame.setActive(false);
        if (motion.type !== 'sway') {
          pose.modify((p) => {
            'worklet';
            const s = copyPose(p, restingPose(0, 0, 0));
            applyMotion(motion, motionDuration(motion), s, p);
            return p;
          });
        }
        current.current = null;
        onDone?.();
        return;
      }
      startedAt.set(-1);
      running.set({ id, motion });
      frame.setActive(focused);
    },
    [focused, frame, pose, reduced, running, startedAt],
  );

  const stop = useCallback(() => {
    current.current = null;
    running.set(null);
    frame.setActive(false);
  }, [frame, running]);

  const place = useCallback(
    (next: BallPose) => {
      stop();
      pose.set({ ...next });
    },
    [pose, stop],
  );

  return [pose, { play, stop, place }];
}
