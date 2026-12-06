import { StyleSheet } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { Icon, type IconName } from '../icon';
import { PressableScale } from './pressable-scale';

interface RoundIconButtonProps {
  icon: IconName;
  /** What it does, for VoiceOver (the button shows only its icon). */
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  /** tinted: the venue's fill and edge, a white icon. white: white, the icon in the venue ink (Done). */
  variant?: 'tinted' | 'white';
}

/**
 * The round icon button of the header row (Help, Profile, Back, Your group, Fix a score): 44 px,
 * the venue's tinted fill and edge, a 20 px white icon; or white with the icon in the venue ink
 * (Fix a score's Done). Shrinks to .95 under the finger.
 */
export function RoundIconButton({
  icon,
  label,
  onPress,
  disabled = false,
  variant = 'tinted',
}: RoundIconButtonProps) {
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
  const white = variant === 'white';
  return (
    <PressableScale
      press="round"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={[
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: theme.radii.pill,
          borderColor: white ? theme.colors.primaryFill : theme.colors.buttonEdge,
          backgroundColor: white ? theme.colors.primaryFill : theme.colors.buttonFill,
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <Icon name={icon} size={20} color={white ? theme.colors.ink : theme.colors.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
