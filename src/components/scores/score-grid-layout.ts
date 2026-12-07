/**
 * Scores, the heat grid (the walkthrough's hgVals and its markup in Scr_ns): holes down, players
 * across. Artboard points.
 */
export const scoresLayout = {
  /** The card: this far in from the screen's sides, and under the header row. */
  inset: 16,
  top: 18,
  /** Room left above the nav (as the round's hole block). */
  bottom: 8,
  /** The hole numbers' column, which stays put while the players scroll. */
  holeColumn: 40,
  /** A player's head: 74 tall, the dot (32) 8 from its top, the name 8 under the dot. */
  headHeight: 74,
  headPadTop: 8,
  headGap: 8,
  headDot: 32,
  /** Whose turn it is: a 2 px white ring, 2 outside the dot. */
  headRing: 2,
  headRingGap: 2,
  namePadX: 2,
  /** The box behind the rows: black 16%, radius 20, padding 8 (left of the holes, top, bottom). */
  boxPad: 8,
  boxRadius: 20,
  /** A row's band (the current hole) and its rounding on the outer ends. */
  bandRadius: 8,
  /** The band's piece behind the hole number goes over this much sideways scroll. */
  bandFade: 4,
  /** 18 holes: compact rows; 9 holes: taller tiles. A gap splits the front and back nine. */
  rows18: {
    rowHeight: 23,
    rowGap: 2,
    tileHeight: 18,
    tileRadius: 8,
    pillHeight: 18,
    pillWidth: 24,
  },
  rows9: {
    rowHeight: 32,
    rowGap: 4,
    tileHeight: 26,
    tileRadius: 10,
    pillHeight: 20,
    pillWidth: 24,
  },
  splitGap: 8,
  /** A row never gets closer to its tile than this (a shorter phone squeezes the rows). */
  minRowOverTile: 2,
  /** A tile: its dashed edge while the hole is being played, the fixed-score dot. */
  tileEdge: 1.5,
  fixedDot: 4,
  fixedDotInset: 3,
  /** The totals: 12 under the box, 56 tall, vs par over the place (4 apart). */
  totalsGap: 12,
  totalsHeight: 56,
  totalsInnerGap: 4,
  placeHeight: 18,
  placePadX: 8,
  /** Up to 3 players the columns share the width (6 apart); from 4 on each keeps 84 (4 apart). */
  scrollFrom: 4,
  columnWidth: 84,
  columnGapShared: 6,
  columnGapScrolling: 4,
  endPad: 8,
  /** The scroller's edges fade out over this much while there is more that way. */
  fadeStart: 20,
  fadeEnd: 36,
} as const;

export interface ScoreGridMetrics {
  /** Rows: height, gap, the tile in them, the hole pill. */
  rowHeight: number;
  rowGap: number;
  tileHeight: number;
  tileRadius: number;
  pillHeight: number;
  pillWidth: number;
  /** The larger tile type (a 9-hole card). */
  largeTiles: boolean;
  /** The hole a gap splits off before (10: front and back nine), or null. */
  splitBefore: number | null;
  /** The box behind the rows, and the whole card, top to bottom. */
  boxHeight: number;
  height: number;
  /** The card is taller than the room: it scrolls up and down too (phones shorter than a 13 mini). */
  scrollsVertically: boolean;
  /** The players' scroller: its width, a column's, the gap, the content's width. */
  scrollerWidth: number;
  columnWidth: number;
  columnGap: number;
  contentWidth: number;
  /** The players scroll sideways (from 4 players, when they do not fit). */
  scrolls: boolean;
  maxScroll: number;
  /** Where a sideways scroll comes to rest: each column's start, and the end. */
  snapOffsets: number[];
}

/**
 * The heat grid's sizes (the walkthrough's hgVals). Up to 3 players the columns share the width;
 * from 4 each keeps 84 and the players scroll sideways under the hole numbers. 18 holes take the
 * compact rows, 9 the taller ones. On a phone shorter than the artboard (the 13 mini) the rows
 * close up (never nearer their tiles than 2) until the card fits above the nav; only if it still
 * does not fit does it scroll up and down.
 */
export function scoreGridMetrics(options: {
  /** The card's width: the screen less the insets. */
  width: number;
  /** The room for the card, top to bottom. */
  height: number;
  holes: number;
  players: number;
  layout: typeof scoresLayout;
}): ScoreGridMetrics {
  const { width, height, holes, players, layout } = options;
  const preset = holes <= 9 ? layout.rows9 : layout.rows18;
  const splitBefore = holes > 9 ? 10 : null;
  const fixed = layout.headHeight + layout.totalsGap + layout.totalsHeight;
  const box = (rowHeight: number) =>
    layout.boxPad * 2 +
    holes * rowHeight +
    Math.max(0, holes - 1) * preset.rowGap +
    (splitBefore !== null ? layout.splitGap : 0);

  let rowHeight: number = preset.rowHeight;
  const missing = fixed + box(rowHeight) - height;
  if (missing > 0 && holes > 0) {
    rowHeight = Math.max(
      preset.tileHeight + layout.minRowOverTile,
      rowHeight - Math.ceil(missing / holes),
    );
  }
  const boxHeight = box(rowHeight);
  const total = fixed + boxHeight;

  const n = Math.max(1, players);
  const scrollerWidth = width - layout.holeColumn;
  const wide = n >= layout.scrollFrom;
  const columnGap = wide ? layout.columnGapScrolling : layout.columnGapShared;
  const columnWidth = wide
    ? layout.columnWidth
    : (scrollerWidth - layout.endPad - (n - 1) * columnGap) / n;
  const contentWidth = n * columnWidth + (n - 1) * columnGap + layout.endPad;
  const maxScroll = Math.max(0, Math.round((contentWidth - scrollerWidth) * 100) / 100);
  const snapOffsets: number[] = [];
  if (maxScroll > 0) {
    for (let x = 0; x < maxScroll; x += columnWidth + columnGap) snapOffsets.push(x);
    snapOffsets.push(maxScroll);
  }

  return {
    rowHeight,
    rowGap: preset.rowGap,
    tileHeight: preset.tileHeight,
    tileRadius: preset.tileRadius,
    pillHeight: preset.pillHeight,
    pillWidth: preset.pillWidth,
    largeTiles: holes <= 9,
    splitBefore,
    boxHeight,
    height: total,
    scrollsVertically: total > height,
    scrollerWidth,
    columnWidth,
    columnGap,
    contentWidth,
    scrolls: maxScroll > 0,
    maxScroll,
    snapOffsets,
  };
}

/**
 * How strongly each edge of the scroller fades, 0 to 1, at a scroll offset: the left one over the
 * first 20 points scrolled, the right one over the last 36 before the end. Both follow the finger.
 */
export function edgeFades(
  x: number,
  maxScroll: number,
  fade: { start: number; end: number },
): { start: number; end: number } {
  'worklet';
  if (maxScroll <= 0) return { start: 0, end: 0 };
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { start: clamp(x / fade.start), end: clamp((maxScroll - x) / fade.end) };
}
