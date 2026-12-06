import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/tokens';

import { bezier, evenWhenReduced } from './easing';

interface FadeSwapOptions {
  /**
   * Comes in only after what it replaces has started to go (the editor's parts as Fix a score
   * opens: 60 ms). Default: at once (the hole's parts as it closes).
   */
  late?: boolean;
  /** Rises this far as it comes in, and drops as far as it goes (the intro: 8). */
  lift?: number;
  /**
   * Read when `shown` changes: jump to the end without motion (its layer is out of sight, e.g.
   * the hole view while Scores is up, and comes in with that layer's own Glide).
   */
  instant?: boolean;
}

/**
 * Parts that swap in place on one view without moving (Fix a score opening on the hole, the
 * walkthrough's edVals): what goes fades out in 200 ms (CSS ease-out), what comes fades in over
 * 280 ms on the `out` curve, so the two overlap and the place is never empty. Reduced motion:
 * the same fades over 200 ms, no lift, no wait.
 */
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
  /** While shown (hidden, it takes no touches and VoiceOver skips it). */
  pointerEvents?: 'auto' | 'box-none';
  children?: ReactNode;
}

/** A view that fades in and out with `useFadeSwap`; hidden, it takes no touches. */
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
