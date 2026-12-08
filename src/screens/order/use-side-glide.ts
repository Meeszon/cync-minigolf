import { useEffect, useRef } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { motion } from '@/theme/motion';

/** Where a layer is: showing (0), or away to the left or right of the one that shows. */
export type Place = -1 | 0 | 1;

interface SideGlideOptions {
  /** Share of the distances: 1 for content, 0.5 for titles. */
  k?: number;
  inDelay?: number;
}

/** Glides a layer out towards its new side, and back in from the side it was on. */
export function useSideGlide(place: Place, options: SideGlideOptions = {}) {
  const { k = 1, inDelay = motion.glide.gap } = options;
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(place === 0 ? 1 : 0);
  const x = useSharedValue(0);
  const last = useRef(place);

  useEffect(() => {
    const was = last.current;
    last.current = place;
    if (was === place || (was !== 0 && place !== 0)) return;
    const { glide, glideReduced } = motion;
    const easing = bezier(motion.easing.out);
    const travel = reduceMotion ? 0 : k;
    if (place === 0) {
      const delay = reduceMotion ? glideReduced.gap : inDelay;
      const duration = reduceMotion ? glideReduced.in : glide.in;
      const timing = { ...evenWhenReduced, duration, easing };
      x.set(glide.from * travel * was);
      x.set(withDelay(delay, withTiming(0, timing)));
      shown.set(withDelay(delay, withTiming(1, timing)));
    } else {
      const duration = reduceMotion ? glideReduced.out : glide.out;
      const timing = { ...evenWhenReduced, duration, easing };
      x.set(withTiming(glide.away * travel * place, timing));
      shown.set(withTiming(0, timing));
    }
  }, [inDelay, k, place, reduceMotion, shown, x]);

  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() }],
  }));
}
