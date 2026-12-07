import { StyleSheet, View } from 'react-native';

import type { Gradient } from '@/venue/types';
import { useTheme } from '@/theme/theme-provider';

export function cssGradient({ colors, positions }: Gradient): string {
  const stops = colors.map((color, i) => `${color} ${Math.round(positions[i] * 1000) / 10}%`);
  return `linear-gradient(180deg, ${stops.join(', ')})`;
}

/** A native gradient, not Skia: it draws in the screen's first frame, where a canvas lags behind. */
export function Ground() {
  const { gradients } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundImage: cssGradient(gradients.ground) }]}
    />
  );
}
