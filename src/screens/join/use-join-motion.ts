import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { bezier } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

interface JoinMotionInput {
  typing: boolean;
  padShown: boolean;
  error: boolean;
  accepted: boolean;
  lineShift: number;
  boxesShift: number;
}

// Scanning ⇄ typing. Under Reduce Motion only opacity changes; things that move jump.
export function useJoinMotion({
  typing,
  padShown,
  error,
  accepted,
  lineShift,
  boxesShift,
}: JoinMotionInput) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { glide } = motion;
  const ease = bezier(motion.easing.out);

  const travel = useSharedValue(0);
  const away = useSharedValue(0);
  const lineSwap = useSharedValue(0);
  const nav = useSharedValue(1);
  const pad = useSharedValue(0);
  const errorOp = useSharedValue(0);
  const lineOp = useSharedValue(1);

  useEffect(() => {
    const to = typing ? 1 : 0;
    travel.set(withTiming(to, { duration: reduceMotion ? 0 : 360, easing: ease }));
    away.set(
      typing
        ? withTiming(1, { duration: glide.out, easing: ease })
        : withDelay(glide.gap, withTiming(0, { duration: glide.in, easing: ease })),
    );
    lineSwap.set(
      typing
        ? withDelay(glide.gap, withTiming(1, { duration: 180, easing: ease }))
        : withTiming(0, { duration: 100, easing: ease }),
    );
    nav.set(
      typing
        ? withTiming(0, { duration: 120, easing: ease })
        : withDelay(glide.gap, withTiming(1, { duration: 200, easing: ease })),
    );
  }, [away, ease, glide, lineSwap, nav, reduceMotion, travel, typing]);

  useEffect(() => {
    pad.set(
      padShown
        ? withDelay(glide.gap, withTiming(1, { duration: glide.in, easing: ease }))
        : withTiming(0, { duration: glide.out, easing: ease }),
    );
  }, [ease, glide, pad, padShown]);

  useEffect(() => {
    errorOp.set(withTiming(error ? 1 : 0, { duration: 180 }));
  }, [error, errorOp]);

  useEffect(() => {
    lineOp.set(withTiming(accepted ? 0 : 1, { duration: 200 }));
  }, [accepted, lineOp]);

  // Plain numbers, read on the UI thread.
  const windowAway = reduceMotion ? 0 : -glide.away;
  const padFrom = reduceMotion ? 0 : glide.away;

  return {
    window: useAnimatedStyle(() => ({
      opacity: 1 - away.get(),
      transform: [{ translateY: windowAway * away.get() }],
    })),
    line: useAnimatedStyle(() => ({
      opacity: lineOp.get(),
      transform: [{ translateY: lineShift * travel.get() }],
    })),
    lineA: useAnimatedStyle(() => ({ opacity: 1 - lineSwap.get() })),
    lineB: useAnimatedStyle(() => ({ opacity: lineSwap.get() })),
    boxes: useAnimatedStyle(() => ({ transform: [{ translateY: boxesShift * travel.get() }] })),
    nav: useAnimatedStyle(() => ({ opacity: nav.get() })),
    pad: useAnimatedStyle(() => ({
      opacity: pad.get(),
      transform: [{ translateY: padFrom * (1 - pad.get()) }],
    })),
    error: useAnimatedStyle(() => ({ opacity: errorOp.get() })),
  };
}
