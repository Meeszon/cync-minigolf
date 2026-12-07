import { useMemo } from 'react';
import { Text, type TextProps } from 'react-native';

import { centredGlyphStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

interface CentredGlyphProps extends Omit<TextProps, 'children'> {
  variant: TextVariant;
  color?: string;
  /** One capital. */
  children: string;
}

/** Puts the capital's ink on the exact centre in any venue font; place it in a centring view. */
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
