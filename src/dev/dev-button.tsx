import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

interface DevButtonProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
}

/** A plain button for dev tools. */
export function DevButton({ label, onPress, selected = false, disabled = false }: DevButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          borderRadius: theme.radii.pill,
          borderColor: theme.colors.buttonEdge,
          backgroundColor: selected ? theme.colors.primaryFill : theme.colors.buttonFill,
          opacity: disabled ? 0.4 : pressed ? 0.7 : 1,
          paddingHorizontal: theme.spacing.sm,
        },
      ]}
    >
      <ThemedText variant="caps" color={selected ? theme.colors.ink : theme.colors.text}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
