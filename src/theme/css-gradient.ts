import type { Gradient } from '@/venue/types';

export function cssGradient({ colors, positions }: Gradient): string {
  const stops = colors.map((color, i) => `${color} ${Math.round(positions[i] * 1000) / 10}%`);
  return `linear-gradient(180deg, ${stops.join(', ')})`;
}
