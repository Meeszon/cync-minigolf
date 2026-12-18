import { useEffect, useState } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import { JOIN_LINK_MOTION as M } from './join-link-layout';

export function typedInAt(code: string): number {
  return M.typeStart + code.length * M.typeStep + M.afterTyped;
}

export function useTypedIn(code: string): string {
  const reduceMotion = useReducedMotion();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const timers = code
      .split('')
      .map((_, i) => setTimeout(() => setCount(i + 1), M.typeStart + i * M.typeStep));
    return () => timers.forEach(clearTimeout);
  }, [code, reduceMotion]);
  return reduceMotion ? code : code.slice(0, count);
}

export function useRise(delay: number) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(0);
  const { arrival, reducedFade } = motion;
  useEffect(() => {
    shown.set(
      withDelay(
        reduceMotion ? 0 : delay,
        withTiming(1, {
          ...evenWhenReduced,
          duration: reduceMotion ? reducedFade : arrival.duration,
          easing: bezier(arrival.easing),
        }),
      ),
    );
  }, [arrival, delay, reduceMotion, reducedFade, shown]);
  const from = reduceMotion ? 0 : arrival.from * 2;
  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * from }],
  }));
}
