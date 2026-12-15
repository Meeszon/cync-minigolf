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

// The other balls fade in place rather than glide (too busy around the rising ball); the picked
// one is hidden under the 3D ball meanwhile, so the grid can fade as one.
export function useSeatsAway(away: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(away ? 0 : 1);

  useEffect(() => {
    const easing = bezier(theme.motion.easing.out);
    shown.set(
      away
        ? withTiming(0, { duration: reduceMotion ? 120 : 200, easing })
        : withDelay(
            reduceMotion ? 60 : 120,
            withTiming(1, { duration: reduceMotion ? 180 : 260, easing }),
          ),
    );
  }, [away, reduceMotion, shown, theme.motion.easing.out]);

  return useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ scale: reduceMotion ? 1 : 0.94 + 0.06 * shown.get() }],
  }));
}
