import { withDelay, withTiming, type EntryAnimationsValues } from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { motion } from '@/theme/motion';

interface EnterFrom {
  y?: number;
  scale?: number;
  duration: number;
  delay?: number;
}

/** Entering animation for what arrives in place. Reduce Motion: opacity only. */
export function enterFrom({ y = 0, scale = 1, duration, delay = 0 }: EnterFrom, reduced: boolean) {
  const timing = { ...evenWhenReduced, duration, easing: bezier(motion.easing.out) };
  const fromY = reduced ? 0 : y;
  const fromScale = reduced ? 1 : scale;
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: fromY }, { scale: fromScale }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, timing)),
        transform: [
          { translateY: withDelay(delay, withTiming(0, timing)) },
          { scale: withDelay(delay, withTiming(1, timing)) },
        ],
      },
    };
  };
}
