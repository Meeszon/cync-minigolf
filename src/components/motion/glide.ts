import { withDelay, withTiming, type EntryAnimationsValues } from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

import { bezier } from './easing';

/**
 * Glide in (the walkthrough's view swap), as a Reanimated entering animation: the new content
 * fades in from 24 px on the side you go to, 260 ms from 80 ms. `dir` 1 goes forward (from the
 * right), -1 back. Reanimated skips it under reduced motion.
 *
 * The full Glide (the old content leaving too, titles going half as far) is a screen transition
 * still to build; see docs/COMPONENTS.md.
 */
export function glideIn(dir: 1 | -1 = 1) {
  const { glide } = motion;
  const easing = bezier(motion.easing.out);
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateX: glide.from * dir }] },
      animations: {
        opacity: withDelay(glide.gap, withTiming(1, { duration: glide.in, easing })),
        transform: [
          { translateX: withDelay(glide.gap, withTiming(0, { duration: glide.in, easing })) },
        ],
      },
    };
  };
}
