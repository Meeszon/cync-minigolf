import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { ThemedText } from '../themed-text';

interface BallDotProps {
  /** The ball's fill colour (BallColor.fill). */
  color: string;
  /** Diameter in points: 28 in the round's ranking and on Results, 32 in the Scores header. */
  size?: number;
  /** The player's initial, in the venue ink. */
  initial?: string;
  /** A 2 pt white ring, as on Results and the podium. */
  ring?: boolean;
  /** The podium's drop shadow (0 8 20 rgba(0,0,0,0.22)). */
  raised?: boolean;
}

/**
 * A player's ball in lists: a flat circle in the ball's colour, with their initial. The walkthrough
 * draws these as plain CSS circles (the In round ranking, the Scores header, Results), so this is a
 * plain view: no shader, no animation work.
 */
export function BallDot({ color, size = 28, initial, ring = false, raised = false }: BallDotProps) {
  const theme = useTheme();
  return (
    <View
      accessible={false}
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          borderWidth: ring ? 2 : 0,
          borderColor: theme.colors.text,
          boxShadow: raised ? '0 8px 20px rgba(0,0,0,0.22)' : undefined,
        },
      ]}
    >
      {initial ? (
        <ThemedText variant="initial" color={theme.colors.ink} allowFontScaling={false}>
          {initial}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
