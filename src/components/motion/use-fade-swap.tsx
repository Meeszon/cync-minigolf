import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './easing';

interface FadeSwapOptions {
  late?: boolean;
  lift?: number;
  instant?: boolean;
  timing?: { out: number; in: number; delay: number };
}

export function useFadeSwap(shown: boolean, options: FadeSwapOptions = {}) {
  const { late = false, lift = 0, instant = false, timing } = options;
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(shown ? 1 : 0);
  const y = useSharedValue(0);

  useEffect(() => {
    const { reducedFade, cssEase, cssEaseOut, easing } = motion;
    const pace = timing ?? motion.fix;
    const travel = reduceMotion ? 0 : lift;
    const to = shown ? 1 : 0;
    if (instant) {
      opacity.set(to);
      y.set(0);
      return;
    }
    if (reduceMotion) {
      opacity.set(
        withTiming(to, { ...evenWhenReduced, duration: reducedFade, easing: bezier(cssEase) }),
      );
      y.set(0);
      return;
    }
    if (shown) {
      const delay = late ? pace.delay : 0;
      const curve = { ...evenWhenReduced, duration: pace.in, easing: bezier(easing.out) };
      y.set(travel);
      opacity.set(withDelay(delay, withTiming(1, curve)));
      y.set(withDelay(delay, withTiming(0, curve)));
    } else {
      const curve = { ...evenWhenReduced, duration: pace.out, easing: bezier(cssEaseOut) };
      opacity.set(withTiming(0, curve));
      y.set(withTiming(travel, curve));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the options are read when `shown` changes
  }, [shown]);

  return useAnimatedStyle(() =>
    lift === 0
      ? { opacity: opacity.get() }
      : { opacity: opacity.get(), transform: [{ translateY: y.get() }] },
  );
}

interface FadeSwapViewProps extends FadeSwapOptions {
  shown: boolean;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'auto' | 'box-none';
  children?: ReactNode;
}

export function FadeSwapView({
  shown,
  style,
  pointerEvents = 'auto',
  children,
  ...options
}: FadeSwapViewProps) {
  const fade = useFadeSwap(shown, options);
  return (
    <Animated.View
      pointerEvents={shown ? pointerEvents : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[style, fade]}
    >
      {children}
    </Animated.View>
  );
}
