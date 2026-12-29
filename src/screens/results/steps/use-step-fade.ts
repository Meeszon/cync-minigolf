import { cancelAnimation, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { bezier, useSharedValues } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';
import type { Step } from './step-track';

export function useStepFade(drag: SharedValue<number>[], reduceMotion: boolean) {
  const theme = useTheme();
  const shown = useSharedValues([1, 0, 0]);
  const shift = useSharedValues([0, 0, 0]);

  const crossFade = (from: Step, to: Step, dir: 1 | -1, dragged: number) => {
    const out = bezier(theme.motion.easing.out);
    [shown[from], shown[to], shift[from], shift[to]].forEach((v) => cancelAnimation(v));
    drag[to].set(0);
    if (reduceMotion) {
      shown[from].set(0);
      drag[from].set(0);
      shown[to].set(0);
      shown[to].set(withTiming(1, { duration: 200 }));
      return;
    }
    const leavingShift = shift[from];
    const leavingDrag = drag[from];
    const leave = dragged * dir < 0 ? RESULTS.swipe.leave : 12;
    shown[from].set(
      withTiming(0, { duration: 140, easing: out }, (done) => {
        'worklet';
        if (!done) return;
        leavingShift.set(0);
        leavingDrag.set(0);
      }),
    );
    shift[from].set(withTiming(-leave * dir, { duration: 140, easing: out }));
    shown[to].set(0);
    shown[to].set(withDelay(80, withTiming(1, { duration: 260, easing: out })));
    shift[to].set(24 * dir);
    shift[to].set(withDelay(80, withTiming(0, { duration: 260, easing: out })));
  };

  return { shown, shift, crossFade };
}
