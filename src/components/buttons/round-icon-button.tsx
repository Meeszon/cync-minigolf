import type { Ref } from 'react';
import { StyleSheet, type HostInstance, type StyleProp, type ViewStyle } from 'react-native';
import type { AnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { Icon, type IconName } from '../icon';
import { PressableScale } from './pressable-scale';

interface RoundIconButtonProps {
  icon: IconName;
  /** For VoiceOver: the button shows only its icon. */
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  variant?: 'tinted' | 'white';
  /** Over the look: e.g. a fill and edge that follow a scroll between grounds. */
  tint?: StyleProp<AnimatedStyle<ViewStyle>>;
  /** What it opens is open: VoiceOver says expanded. */
  expanded?: boolean;
  ref?: Ref<HostInstance>;
}

export function RoundIconButton({
  icon,
  label,
  onPress,
  disabled = false,
  variant = 'tinted',
  tint,
  expanded,
  ref,
}: RoundIconButtonProps) {
  const theme = useTheme();
  const look = useRoundButtonLook(variant);
  const white = variant === 'white';
  return (
    <PressableScale
      press="round"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      aria-expanded={expanded}
      ref={ref}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={[look, { opacity: disabled ? 0.4 : 1 }, tint]}
    >
      <Icon name={icon} size={20} color={white ? theme.colors.ink : theme.colors.text} />
    </PressableScale>
  );
}

/** The round button's circle, for anything that should sit in the header looking like one. */
export function useRoundButtonLook(variant: RoundIconButtonProps['variant'] = 'tinted') {
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
  const white = variant === 'white';
  return [
    styles.button,
    {
      width: size,
      height: size,
      borderRadius: theme.radii.pill,
      borderColor: white ? theme.colors.primaryFill : theme.colors.buttonEdge,
      backgroundColor: white ? theme.colors.primaryFill : theme.colors.buttonFill,
    },
  ];
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
