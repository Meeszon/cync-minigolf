import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { ThemedText } from './themed-text';

interface PillProps {
  label: string;
  /** White with ink text; else clear. */
  filled?: boolean;
  variant: TextVariant;
  height: number;
  /** `minWidth` keeps a one-digit label round. */
  padX?: number;
  minWidth?: number;
  /** The label's colour when clear. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function Pill({
  label,
  filled = false,
  variant,
  height,
  padX = 0,
  minWidth,
  color,
  style,
}: PillProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.pill,
        {
          height,
          minWidth,
          paddingHorizontal: padX,
          borderRadius: height / 2,
          backgroundColor: filled ? theme.colors.primaryFill : 'transparent',
        },
        style,
      ]}
    >
      <ThemedText
        variant={variant}
        numberOfLines={1}
        allowFontScaling={false}
        color={filled ? theme.colors.ink : (color ?? theme.colors.text)}
        style={styles.label}
      >
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
