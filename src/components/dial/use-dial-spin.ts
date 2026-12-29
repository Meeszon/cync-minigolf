import { useCallback, useEffect } from 'react';
import { GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import { useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { logGesture, touchLogOn, useTouchLogValues } from '@/monitoring/touch-log';

import type { BallPose } from '../ball';
import { dragSpin, releaseSpin } from '../ball/spin';
import { useSwipedPage } from '../motion/page-swipe';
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
    if (!free) letGo();
  }, [free, letGo]);

  const page = useSwipedPage()?.pan;
  const ready = useCallback(() => {
    'worklet';
    const seat = inSpot.get();
    return seat >= 0 && canGrab(tracks.get()[seat]) && poses[seat].get().opacity >= 1;
  }, [inSpot, poses, tracks]);
  useTouchLogValues('BALL', { enabled: free, spinnable, focused, blocksPage: !!page });
  const gesture = usePanGesture({
    testID: 'dial-spin',
    minDistance: 0,
    enabled: free,
    block: page,
    onTouchesDown: (e) => {
      'worklet';
      if (touchLogOn) {
        const seat = inSpot.get();
        const track = seat < 0 ? undefined : tracks.get()[seat];
        const { rolling, spinning, pending } = track ?? {};
        const opacity = seat < 0 ? undefined : poses[seat].get().opacity;
        const values = { ready: ready(), seat, rolling, spinning, pending, opacity };
        scheduleOnRN(logGesture, 'BALL', 'down', { ...values, fingers: e.numberOfTouches });
      }
      // Failing at once hands the finger to the page swipe, which waits for this one.
      if (e.numberOfTouches === 1 && !ready()) GestureStateManager.fail(e.handlerTag);
    },
    onBegin: () => {
      'worklet';
      if (touchLogOn) {
        const { seat: spun, spin } = dialSpin.get();
        scheduleOnRN(logGesture, 'BALL', 'begin', { ready: ready(), spun, gliding: !!spin.glide });
      }
      if (!ready()) return;
      const seat = inSpot.get();
      const d = dialSpin.get();
      const before = d.seat;
      const left = before !== seat && isSpun(d, before);
      grabDialSpin(d, seat, Date.now());
      if (left) write(before);
      scheduleOnRN(wake);
    },
    onActivate: () => {
      'worklet';
      if (!touchLogOn) return;
      const { seat, spin } = dialSpin.get();
      scheduleOnRN(logGesture, 'BALL', 'activate', { seat, held: spin.dragging });
    },
    onUpdate: (e) => {
      'worklet';
      const d = dialSpin.get();
      if (d.seat < 0) return;
      const radius = poses[d.seat].get().size / 2;
      dragSpin(d.spin, e.changeX, e.changeY, radius, Date.now());
    },
    onFinalize: (e) => {
      'worklet';
      if (touchLogOn) {
        const { canceled, absoluteX: x, absoluteY: y } = e;
        const { spin } = dialSpin.get();
        const values = { canceled, x, y, held: spin.dragging, rolled: spin.rolled };
        scheduleOnRN(logGesture, 'BALL', 'finalize', values);
      }
      releaseSpin(dialSpin.get().spin, Date.now());
    },
  });
  return { gesture, letGo };
}
