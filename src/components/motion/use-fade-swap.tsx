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
  /** Comes in only after what it replaces has started to go. */
  late?: boolean;
  /** Rises this far as it comes in, and drops as far as it goes. */
  lift?: number;
  /** Read when `shown` changes: jump without motion (for a layer that is out of sight). */
  instant?: boolean;
}

/** Parts that cross-fade in place; the fades overlap so the place is never empty. */
export function useFadeSwap(shown: boolean, options: FadeSwapOptions = {}) {
  const { late = false, lift = 0, instant = false } = options;
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(shown ? 1 : 0);
  const y = useSharedValue(0);

  useEffect(() => {
    const { fix, reducedFade, cssEase, cssEaseOut, easing } = motion;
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
      const delay = late ? fix.delay : 0;
      const timing = { ...evenWhenReduced, duration: fix.in, easing: bezier(easing.out) };
      y.set(travel);
      opacity.set(withDelay(delay, withTiming(1, timing)));
      y.set(withDelay(delay, withTiming(0, timing)));
    } else {
      const timing = { ...evenWhenReduced, duration: fix.out, easing: bezier(cssEaseOut) };
      opacity.set(withTiming(0, timing));
      y.set(withTiming(travel, timing));
    }
    // `late`, `lift` and `instant` are read when `shown` changes; they start nothing by themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

/** Hidden, it takes no touches and VoiceOver skips it. */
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
