import {
  withDelay,
  withTiming,
  type EntryAnimationsValues,
  type ExitAnimationsValues,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';

/** 1: forward (a push; in place, upwards). -1: back. */
export type GlideDirection = 1 | -1;

/**
 * Vertical Glide for words that swap in place (the header title, a button's neighbours): in from
 * `k` × 24 px below (dir 1) or above (dir -1), 260 ms from 80 ms. Under reduced motion: opacity
 * only, 180 ms from 60 ms.
 */
export function glideInY(dir: GlideDirection, k: number, reduceMotion: boolean) {
  const { glide, glideReduced } = motion;
  const easing = bezier(motion.easing.out);
  const from = reduceMotion ? 0 : glide.from * k * dir;
  const duration = reduceMotion ? glideReduced.in : glide.in;
  const delay = reduceMotion ? glideReduced.gap : glide.gap;
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: from }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { ...evenWhenReduced, duration, easing })),
        transform: [
          { translateY: withDelay(delay, withTiming(0, { ...evenWhenReduced, duration, easing })) },
        ],
      },
    };
  };
}

/** Vertical Glide out: `k` × 12 px up (dir 1) or down (dir -1), 140 ms (reduced: fade, 120 ms). */
export function glideOutY(dir: GlideDirection, k: number, reduceMotion: boolean) {
  const { glide, glideReduced } = motion;
  const easing = bezier(motion.easing.out);
  const to = reduceMotion ? 0 : -glide.away * k * dir;
  const duration = reduceMotion ? glideReduced.out : glide.out;
  return (_values: ExitAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: {
        opacity: withTiming(0, { ...evenWhenReduced, duration, easing }),
        transform: [{ translateY: withTiming(to, { ...evenWhenReduced, duration, easing }) }],
      },
    };
  };
}
