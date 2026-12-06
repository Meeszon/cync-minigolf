import type { scoresLayout } from '@/theme/tokens';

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
