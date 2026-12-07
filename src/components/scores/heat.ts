/** The heat grid's fills: fewer strokes, a brighter tile; a hole in one solid white. */
export const scoresColors = {
  heat1: '#FFFFFF',
  heat2: 'rgba(255,255,255,0.28)',
  heat3: 'rgba(255,255,255,0.15)',
  heat4: 'rgba(255,255,255,0.06)',
  heat5: 'rgba(0,0,0,0.22)',
  /** An empty tile: on the current hole, and on any other. */
  emptyCurrent: 'rgba(255,255,255,0.06)',
  empty: 'rgba(255,255,255,0.03)',
  /** The current hole's band, and the box behind the rows. */
  band: 'rgba(255,255,255,0.16)',
  box: 'rgba(0,0,0,0.16)',
  /** A player's totals while they are still to play the current hole. */
  totalsDim: 0.45,
} as const;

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
