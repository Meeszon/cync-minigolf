import { useCallback, useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { BallPose } from '../ball';
import { dragSpin, releaseSpin } from '../ball/spin';
import type { DialTrack } from './dial-motion';
import { canGrab, DIAL_SPIN, grabDialSpin, isSpun, takeOver, type DialSpin } from './dial-spin';

interface DialSpinOptions {
  dialSpin: SharedValue<DialSpin>;
  inSpot: SharedValue<number>;
  tracks: SharedValue<DialTrack[]>;
  poses: SharedValue<BallPose>[];
  spinnable: boolean;
  focused: boolean;
  write: (seat: number) => void;
  wake: () => void;
}

export function useDialSpin({
  dialSpin,
  inSpot,
  tracks,
  poses,
  spinnable,
  focused,
  write,
  wake,
}: DialSpinOptions) {
  const reduceMotion = useReducedMotion();
  const free = spinnable && focused;
  const on = useSharedValue(free);
  const letGo = useCallback(
    (seat?: number) => {
      scheduleOnUI(
        (s: number, seconds: number) => {
          'worklet';
          const d = dialSpin.get();
          const spun = s < 0 ? d.seat : s;
          if (!isSpun(d, spun)) return;
          takeOver(d, spun, seconds);
          write(spun);
        },
        seat ?? -1,
        reduceMotion || !focused ? 0 : DIAL_SPIN.handBack,
      );
      wake();
    },
    [dialSpin, focused, reduceMotion, wake, write],
  );
  useEffect(() => {
    on.set(free);
    if (!free) letGo();
  }, [free, letGo, on]);

  // Stays on for a finger already down: switched off, the page swipe would take the touch over.
  const held = useSharedValue(false);
  const enabled = useDerivedValue(() => held.get() || (on.get() && inSpot.get() >= 0));
  const gesture = usePanGesture({
    testID: 'dial-spin',
    minDistance: 0,
    enabled,
    onBegin: () => {
      'worklet';
      held.set(true);
      const seat = inSpot.get();
      if (!on.get() || seat < 0 || !canGrab(tracks.get()[seat])) return;
      if (poses[seat].get().opacity < 1) return;
      const d = dialSpin.get();
      const before = d.seat;
      const left = before !== seat && isSpun(d, before);
      grabDialSpin(d, seat, Date.now());
      if (left) write(before);
      scheduleOnRN(wake);
    },
    onUpdate: (e) => {
      'worklet';
      const d = dialSpin.get();
      if (d.seat < 0) return;
      const radius = poses[d.seat].get().size / 2;
      dragSpin(d.spin, e.changeX, e.changeY, radius, Date.now());
    },
    onFinalize: () => {
      'worklet';
      held.set(false);
      releaseSpin(dialSpin.get().spin, Date.now());
    },
  });
  return { gesture, letGo };
}
