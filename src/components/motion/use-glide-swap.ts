import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';
import type { GlideDirection } from './glide';

interface GlideSwapOptions {
  k?: number;
  inDelay?: number;
  inDuration?: number;
}

export function useGlideSwap(
  visible: boolean,
  dir: GlideDirection | 0,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `dir` is read when `visible` changes
  }, [visible]);

  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: y.get() }],
  }));
}
