import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { CentredGlyph } from '../centred-glyph';

interface BallDotProps {
  color: string;
  size?: number;
  initial?: string;
  ring?: boolean;
  ringWidth?: number;
  glyph?: TextVariant;
  /** A default drop shadow; `shadow` overrides it. */
  raised?: boolean;
  shadow?: string;
  /** A ring with a gap outside the dot (whoever's turn it is). */
  outline?: boolean;
}

const OUTLINE = { width: 2, gap: 2 };

/** A player's ball in lists: a plain view, no shader. */
export function BallDot({
  color,
  size = 28,
  initial,
  ring = false,
  ringWidth = 2,
  glyph = 'initial',
  raised = false,
  shadow,
  outline = false,
}: BallDotProps) {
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
          borderWidth: ring ? ringWidth : 0,
          borderColor: theme.colors.text,
          boxShadow: shadow ?? (raised ? '0 8px 20px rgba(0,0,0,0.22)' : undefined),
        },
      ]}
    >
      {initial ? (
        <CentredGlyph variant={glyph} color={theme.colors.ink}>
          {initial}
        </CentredGlyph>
      ) : null}
      {outline ? (
        <View
          pointerEvents="none"
          style={[
            styles.outline,
            {
              borderRadius: size / 2 + OUTLINE.gap + OUTLINE.width,
              borderWidth: OUTLINE.width,
              borderColor: theme.colors.text,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {
    position: 'absolute',
    top: -(OUTLINE.gap + OUTLINE.width),
    left: -(OUTLINE.gap + OUTLINE.width),
    right: -(OUTLINE.gap + OUTLINE.width),
    bottom: -(OUTLINE.gap + OUTLINE.width),
  },
});
