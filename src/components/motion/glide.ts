import {
  withDelay,
  withTiming,
  type EntryAnimationsValues,
  type ExitAnimationsValues,
} from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

import { bezier, evenWhenReduced } from './easing';

/** 1: forward (a push; in place, upwards). -1: back. */
export type GlideDirection = 1 | -1;

/**
 * Glide in, as a Reanimated entering animation: the new content fades in from 24 px on the side
 * you go to, 260 ms from 80 ms. `dir` 1 goes forward (from the right), -1 back. Reanimated skips
 * it under reduced motion.
 */
export function glideIn(dir: GlideDirection = 1) {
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
