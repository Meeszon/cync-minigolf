import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

/**
 * The coupon's takeover sends the nav down and fades it; under Reduce Motion it only fades. Under a
 * page (`covered`) it just jumps.
 */
export function useNavAway(away: boolean, covered: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const fade = useSharedValue(away ? 1 : 0);
  const slide = useSharedValue(away ? 1 : 0);
  useEffect(() => {
    const { holeInOne, cssEaseOut, easing, reducedFade } = theme.motion;
    const to = away ? 1 : 0;
    if (covered) {
      fade.set(to);
      slide.set(reduceMotion ? 0 : to);
      return;
    }
    fade.set(
      withTiming(to, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.navFade,
        easing: bezier(cssEaseOut),
      }),
    );
    slide.set(
      reduceMotion
        ? 0
        : withTiming(to, {
            ...evenWhenReduced,
            duration: holeInOne.navSlide,
            easing: bezier(easing.out),
          }),
    );
  }, [away, covered, fade, reduceMotion, slide, theme.motion]);
  return useAnimatedStyle(() => ({
    opacity: 1 - fade.get(),
    transform: [{ translateY: slide.get() * theme.motion.holeInOne.navAway }],
  }));
}
