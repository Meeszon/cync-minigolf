import { useEffect, useRef } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';

export type Place = -1 | 0 | 1;

interface SideGlideOptions {
  k?: number;
  inDelay?: number;
  hidden?: boolean;
}

export function useSideGlide(place: Place, options: SideGlideOptions = {}) {
  const { k = 1, inDelay = motion.glide.gap, hidden = false } = options;
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(place === 0 ? 1 : 0);
  const x = useSharedValue(0);
  const last = useRef(place);
  const wasHidden = useRef(hidden);

  useEffect(() => {
    const was = last.current;
    const unseen = hidden || wasHidden.current;
    last.current = place;
    wasHidden.current = hidden;
    if (was === place || (was !== 0 && place !== 0)) return;
    if (unseen) {
      x.set(0);
      shown.set(place === 0 ? 1 : 0);
      return;
    }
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
  }, [hidden, inDelay, k, place, reduceMotion, shown, x]);

  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() }],
  }));
}
