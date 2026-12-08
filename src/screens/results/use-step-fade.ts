import { cancelAnimation, withDelay, withTiming } from 'react-native-reanimated';

import { bezier, useSharedValues } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import type { Step } from './step-track';

/** The step cards' cross-fade: the old one leaves a little to the side, the new one comes in. */
export function useStepFade(reduceMotion: boolean) {
  const theme = useTheme();
  const shown = useSharedValues([1, 0, 0]);
  const shift = useSharedValues([0, 0, 0]);

  const crossFade = (from: Step, to: Step, dir: 1 | -1) => {
    const out = bezier(theme.motion.easing.out);
    [shown[from], shown[to], shift[from], shift[to]].forEach((v) => cancelAnimation(v));
    if (reduceMotion) {
      shown[from].set(0);
      shown[to].set(0);
      shown[to].set(withTiming(1, { duration: 200 }));
      return;
    }
    const leavingShift = shift[from];
    shown[from].set(
      withTiming(0, { duration: 140, easing: out }, (done) => {
        'worklet';
        if (done) leavingShift.set(0);
      }),
    );
    shift[from].set(withTiming(-12 * dir, { duration: 140, easing: out }));
    shown[to].set(0);
    shown[to].set(withDelay(80, withTiming(1, { duration: 260, easing: out })));
    shift[to].set(24 * dir);
    shift[to].set(withDelay(80, withTiming(0, { duration: 260, easing: out })));
  };

  return { shown, shift, crossFade };
}
