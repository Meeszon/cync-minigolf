import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { ThemedText } from '../themed-text';
import { PressableScale } from './pressable-scale';

interface TextButtonProps {
  label: string;
  onPress: () => void;
  /** 48 by default (Hole in one's Keep playing). */
  height?: number;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * A quiet button: only its label (the button style, 18/22, white), the full width it is given and
 * 48 tall, shrinking to .97 under the finger like the primary button above it.
 */
export function TextButton({
  label,
  onPress,
  height = 48,
  accessibilityHint,
  style,
  testID,
}: TextButtonProps) {
  const theme = useTheme();
  return (
    <PressableScale
      press="pill"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      testID={testID}
      style={[styles.button, { height }, style]}
    >
      <ThemedText variant="button" color={theme.colors.text} numberOfLines={1}>
        {label}
      </ThemedText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
