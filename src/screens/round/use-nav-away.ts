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
 * The coupon's takeover sends the nav down 48 and fades it (420 ms on `out`, 240 ms ease-out), and
 * brings it back the same way; under Reduce Motion it only fades.
 */
export function useNavAway(away: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const fade = useSharedValue(away ? 1 : 0);
  const slide = useSharedValue(away ? 1 : 0);
  useEffect(() => {
    const { holeInOne, cssEaseOut, easing, reducedFade } = theme.motion;
    fade.set(
      withTiming(away ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.navFade,
        easing: bezier(cssEaseOut),
      }),
    );
    slide.set(
      reduceMotion
        ? 0
        : withTiming(away ? 1 : 0, {
            ...evenWhenReduced,
            duration: holeInOne.navSlide,
            easing: bezier(easing.out),
          }),
    );
  }, [away, fade, reduceMotion, slide, theme.motion]);
  return useAnimatedStyle(() => ({
    opacity: 1 - fade.get(),
    transform: [{ translateY: slide.get() * theme.motion.holeInOne.navAway }],
  }));
}
