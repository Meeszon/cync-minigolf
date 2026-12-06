import type { scoresColors } from '@/theme/tokens';

/**
 * A finished hole's tile (the walkthrough's heat): the fewer strokes, the brighter. A hole in one
 * (1) is solid white with the number in the venue ink; 2 to 4 are white at 28, 15 and 6%; 5 and up
 * go darker than the ground.
 */
export function heatTile(
  strokes: number,
  colors: typeof scoresColors,
  ink: string,
  text: string,
): { fill: string; color: string } {
  if (strokes <= 1) return { fill: colors.heat1, color: ink };
  if (strokes === 2) return { fill: colors.heat2, color: text };
  if (strokes === 3) return { fill: colors.heat3, color: text };
  if (strokes === 4) return { fill: colors.heat4, color: text };
  return { fill: colors.heat5, color: text };
}
