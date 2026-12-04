import { StyleSheet, View } from 'react-native';

import type { Gradient } from '@/venue/types';
import { useTheme } from '@/theme/theme-provider';

/** A top-to-bottom gradient as a CSS `linear-gradient`, for a view's `backgroundImage`. */
export function cssGradient({ colors, positions }: Gradient): string {
  const stops = colors.map((color, i) => `${color} ${Math.round(positions[i] * 1000) / 10}%`);
  return `linear-gradient(180deg, ${stops.join(', ')})`;
}

/**
 * The venue's background gradient, filling the screen behind the content. A plain view with a
 * native gradient: it is drawn in the same frame as the screen appears (a Skia canvas takes a
 * frame or more, and the stack's dark backdrop showed through meanwhile, dimming the ground).
 */
export function Ground() {
  const { gradients } = useTheme();
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundImage: cssGradient(gradients.ground) }]}
    />
  );
}
