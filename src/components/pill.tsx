import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { ThemedText } from './themed-text';

interface PillProps {
  label: string;
  /** White with the label in the venue ink (the leader's "1st", the current hole); else clear. */
  filled?: boolean;
  /** The type style: caps for a place ("cue"), a number for a hole ("gridLabel"). */
  variant: TextVariant;
  height: number;
  /** Padding each side, and the least width (a one-digit hole stays round). */
  padX?: number;
  minWidth?: number;
  /** The label's colour when the pill is clear (default white). */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * A small rounded label (radius 999): filled white with ink text, or clear with white text. On
 * Scores: the hole numbers down the side (the current one filled) and each player's place under
 * their totals (the leader's filled). Later: the "You" tag, vs par on Results.
 */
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
