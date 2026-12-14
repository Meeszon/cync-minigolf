/** The heat grid's fills: fewer strokes (or better vs par), a brighter tile; the best solid white. */
export const scoresColors = {
  heat1: '#FFFFFF',
  heat2: 'rgba(255,255,255,0.28)',
  heat3: 'rgba(255,255,255,0.15)',
  heat4: 'rgba(255,255,255,0.06)',
  heat5: 'rgba(0,0,0,0.22)',
  emptyCurrent: 'rgba(255,255,255,0.06)',
  empty: 'rgba(255,255,255,0.03)',
  band: 'rgba(255,255,255,0.16)',
  box: 'rgba(0,0,0,0.16)',
  rowPressed: 'rgba(255,255,255,0.08)',
  /** Totals opacity while the player is still to play the current hole. */
  totalsDim: 0.45,
} as const;

/** A finished tile's fill and text colour for its heat: 1 the brightest, 5 and up the darkest. */
export function heatTile(
  heat: number,
  colors: typeof scoresColors,
  ink: string,
  text: string,
): { fill: string; color: string } {
  if (heat <= 1) return { fill: colors.heat1, color: ink };
  if (heat === 2) return { fill: colors.heat2, color: text };
  if (heat === 3) return { fill: colors.heat3, color: text };
  if (heat === 4) return { fill: colors.heat4, color: text };
  return { fill: colors.heat5, color: text };
}
