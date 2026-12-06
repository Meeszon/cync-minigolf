import { useMemo } from 'react';
import { Text, type TextProps } from 'react-native';

import { centredGlyphStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

interface CentredGlyphProps extends Omit<TextProps, 'children'> {
  /** The type style it takes its font and size from. */
  variant: TextVariant;
  /** Defaults to the theme's text colour. */
  color?: string;
  /** One capital, e.g. a player's initial. */
  children: string;
}

/**
 * A single capital (a player's initial) on the exact centre of the view that centres it, in every
 * venue's font: the font's own line box, the capital's ink moved onto its middle from the face's
 * metrics, no letter-spacing (see centredGlyphStyle). Put it in a view that centres its child.
 */
export function CentredGlyph({ variant, color, style, ...props }: CentredGlyphProps) {
  const theme = useTheme();
  const glyph = useMemo(() => centredGlyphStyle(theme.text[variant]), [theme, variant]);
  return (
    <Text
      allowFontScaling={false}
      style={[glyph, { color: color ?? theme.colors.text }, style]}
      {...props}
    />
  );
}
