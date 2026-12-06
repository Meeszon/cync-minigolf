import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

import { bezier, evenWhenReduced } from './easing';
import type { GlideDirection } from './glide';

interface GlideSwapOptions {
  /** Share of the distances: 1 for content, 0.5 for titles. */
  k?: number;
  /** When it comes in, in ms (default: the Glide's 80 ms). */
  inDelay?: number;
  /** How long it takes to come in, in ms (default: the Glide's 260 ms). */
  inDuration?: number;
}

/**
 * Vertical Glide for content that swaps in place on one screen (around the ball on Pick your
 * ball / Your name). Leaving, it fades out moving `k` × 12 px up (dir 1, forward) or down (dir
 * -1, back) in 140 ms; arriving, it fades in from `k` × 24 px below (forward) or above (back),
 * 260 ms from 80 ms. It starts in place, without motion. Reduced motion: opacity only.
 */
export function useGlideSwap(
  visible: boolean,
  dir: GlideDirection,
  options: GlideSwapOptions = {},
) {
  const { k = 1, inDelay, inDuration } = options;
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(visible ? 1 : 0);
  const y = useSharedValue(0);

  useEffect(() => {
    const { glide, glideReduced } = motion;
    const easing = bezier(motion.easing.out);
    const travel = reduceMotion ? 0 : k;
    if (visible) {
      const delay = reduceMotion ? glideReduced.gap : (inDelay ?? glide.gap);
      const duration = reduceMotion ? glideReduced.in : (inDuration ?? glide.in);
      if (shown.get() === 1) return;
      y.set(glide.from * travel * dir);
      y.set(withDelay(delay, withTiming(0, { ...evenWhenReduced, duration, easing })));
      shown.set(withDelay(delay, withTiming(1, { ...evenWhenReduced, duration, easing })));
    } else {
      const duration = reduceMotion ? glideReduced.out : glide.out;
      shown.set(withTiming(0, { ...evenWhenReduced, duration, easing }));
      y.set(withTiming(-glide.away * travel * dir, { ...evenWhenReduced, duration, easing }));
    }
    // `dir` is read when `visible` changes; it does not start a swap by itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: y.get() }],
  }));
}
