import { useEffect } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';

export function useNavFade(to: number) {
  const theme = useTheme();
  const value = useSharedValue(to);
  useEffect(() => {
    value.set(
      withTiming(to, {
        ...evenWhenReduced,
        duration: theme.motion.navTab,
        easing: bezier(theme.motion.cssEaseOut),
      }),
    );
  }, [value, theme.motion, to]);
  return value;
}

export function useNavPress() {
  const theme = useTheme();
  const pressed = useSharedValue(0);
  const { navPress, cssEaseOut } = theme.motion;
  const to = (value: number, duration: number) =>
    pressed.set(withTiming(value, { ...evenWhenReduced, duration, easing: bezier(cssEaseOut) }));
  return {
    pressed,
    onPressIn: () => to(1, navPress.in),
    onPressOut: () => to(0, navPress.out),
  };
}
