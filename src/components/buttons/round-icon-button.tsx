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
}

/**
 * The round icon button of the header row (Help, Profile, Back, Your group, Fix a score): 44 px,
 * the venue's tinted fill and edge, a 20 px white icon. Shrinks to .95 under the finger.
 */
export function RoundIconButton({ icon, label, onPress, disabled = false }: RoundIconButtonProps) {
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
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
          borderColor: theme.colors.buttonEdge,
          backgroundColor: theme.colors.buttonFill,
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <Icon name={icon} size={20} color={theme.colors.text} />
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
