import { useEffect, useState } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

function useExitDuration() {
  const { motion } = useTheme();
  return useReducedMotion() ? motion.glideReduced.out : motion.glide.out;
}

export function useLeaving<T extends { key: string }>(view: T): T[] {
  const exit = useExitDuration();
  const [last, setLast] = useState(view);
  const [left, setLeft] = useState<T[]>([]);
  if (last !== view) {
    setLast(view);
    if (last.key !== view.key) {
      setLeft((gone) => [...gone.filter((old) => old.key !== view.key), last]);
    }
  }

  useEffect(() => {
    if (left.length === 0) return;
    const timer = setTimeout(() => setLeft([]), exit);
    return () => clearTimeout(timer);
  }, [left, exit]);

  return left.filter((old) => old.key !== view.key);
}

export function useLeaveStyle(leaving: boolean) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const exit = useExitDuration();
  const gone = useSharedValue(0);
  const away = reduceMotion ? 0 : motion.glide.away * motion.glide.title;

  useEffect(() => {
    if (!leaving) return;
    gone.set(
      withTiming(1, { ...evenWhenReduced, duration: exit, easing: bezier(motion.easing.out) }),
    );
  }, [exit, gone, leaving, motion]);

  return useAnimatedStyle(() => ({
    opacity: 1 - gone.get(),
    transform: [{ translateY: -away * gone.get() }],
  }));
}
