import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { useRoundButtonLook } from '../buttons/round-icon-button';
import { PressableScale } from '../buttons/pressable-scale';
import { Icon, type IconName } from '../icon';
import { bezier, evenWhenReduced } from '../motion';

/** A header round button that stays on: white with an ink icon, the colours cross-fading. */
export function HeaderToggle({
  icon,
  iconSize,
  label,
  on,
  onPress,
}: {
  icon: IconName;
  iconSize: number;
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const look = useRoundButtonLook();
  const lit = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    lit.set(
      withTiming(on ? 1 : 0, {
        ...evenWhenReduced,
        duration: theme.motion.toggle,
        easing: bezier(theme.motion.cssEaseOut),
      }),
    );
  }, [lit, on, theme.motion]);

  const { buttonFill, buttonEdge, primaryFill } = theme.colors;
  const circle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(lit.get(), [0, 1], [buttonFill, primaryFill]),
    borderColor: interpolateColor(lit.get(), [0, 1], [buttonEdge, primaryFill]),
  }));
  const inkIcon = useAnimatedStyle(() => ({ opacity: lit.get() }));
  return (
    <PressableScale
      press="round"
      accessibilityRole="togglebutton"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      hitSlop={4}
    >
      <Animated.View style={[look, circle]}>
        <Icon name={icon} size={iconSize} color={theme.colors.text} />
        <Animated.View style={[styles.over, inkIcon]}>
          <Icon name={icon} size={iconSize} color={theme.colors.ink} />
        </Animated.View>
      </Animated.View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  over: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
