import { useCallback, useEffect, useMemo, useRef } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  useFrameCallback,
  useSharedValue,
  type FrameCallback,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '../motion/haptics';

import type { BallPose } from './pose';
import {
  applySpin,
  dragSpin,
  glideSpinHome,
  grabSpin,
  isSpinAtRest,
  releaseSpin,
  resetSpin,
  restingSpin,
  spinTurns,
  stepSpin,
} from './spin';

export interface BallSpinControls {
  /** Lets the finger spin the ball (true) or not; a running spin carries on. */
  setEnabled: (on: boolean) => void;
  /** Rolls home over `seconds` while a motion takes the ball elsewhere. */
  glideHome: (seconds: number) => void;
  /** Logo forward at once. */
  reset: () => void;
}

/**
 * A finger turns the ball (the pose's extra turn) on the UI thread; the frame callback runs only
 * while it is spinning or can be spun. Each whole turn ticks, but not the glide home.
 */
export function useBallSpin(pose: SharedValue<BallPose>) {
  const spin = useSharedValue(restingSpin());
  const enabled = useSharedValue(false);
  const frameRef = useRef<FrameCallback | null>(null);

  const sleep = useCallback(() => {
    if (!enabled.get()) frameRef.current?.setActive(false);
  }, [enabled]);

  const frame = useFrameCallback((info) => {
    'worklet';
    const s = spin.get();
    if (isSpinAtRest(s)) {
      if (!enabled.get()) scheduleOnRN(sleep);
      return;
    }
    const turns = spinTurns(s);
    stepSpin(s, (info.timeSincePreviousFrame ?? 16) / 1000);
    if (spinTurns(s) > turns) scheduleOnRN(haptics.tick);
    applySpin(s, pose.get());
    pose.modify();
  }, false);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const gesture = usePanGesture({
    minDistance: 0,
    enabled,
    onBegin: () => {
      'worklet';
      grabSpin(spin.get(), Date.now());
    },
    onUpdate: (e) => {
      'worklet';
      dragSpin(spin.get(), e.changeX, e.changeY, pose.get().size / 2, Date.now());
    },
    onFinalize: () => {
      'worklet';
      releaseSpin(spin.get(), Date.now());
    },
  });

  const controls = useMemo<BallSpinControls>(
    () => ({
      setEnabled: (on) => {
        enabled.set(on);
        if (on) frame.setActive(true);
      },
      glideHome: (seconds) => {
        enabled.set(false);
        frame.setActive(true);
        spin.modify((s) => {
          'worklet';
          if (!isSpinAtRest(s)) glideSpinHome(s, seconds);
          return s;
        });
      },
      reset: () => {
        enabled.set(false);
        spin.modify((s) => {
          'worklet';
          resetSpin(s);
          applySpin(s, pose.get());
          pose.modify();
          return s;
        });
      },
    }),
    [enabled, frame, pose, spin],
  );

  return { gesture, controls };
}
