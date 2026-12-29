import { useCallback, useEffect, useMemo, useRef } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  useFrameCallback,
  useSharedValue,
  type FrameCallback,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spinHaptic } from '../motion/haptics';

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
  stepSpin,
} from './spin';
import { resetFeel, restingFeel, stepFeel } from './spin-feel';

interface BallSpinControls {
  setEnabled: (on: boolean) => void;
  glideHome: (seconds: number) => void;
  reset: () => void;
}

export function useBallSpin(pose: SharedValue<BallPose>) {
  const spin = useSharedValue(restingSpin());
  const feel = useSharedValue(restingFeel());
  const enabled = useSharedValue(false);
  const frameRef = useRef<FrameCallback | null>(null);

  const sleep = useCallback(() => {
    if (!enabled.get()) frameRef.current?.setActive(false);
  }, [enabled]);

  const frame = useFrameCallback((info) => {
    'worklet';
    const s = spin.get();
    if (isSpinAtRest(s)) {
      resetFeel(feel.get());
      if (!enabled.get()) scheduleOnRN(sleep);
      return;
    }
    const seconds = (info.timeSincePreviousFrame ?? 16) / 1000;
    stepSpin(s, seconds);
    const haptic = stepFeel(feel.get(), s, seconds);
    if (haptic) scheduleOnRN(spinHaptic, haptic, Date.now());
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
