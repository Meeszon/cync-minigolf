/** Holes down, players across. Artboard points. */
export const scoresLayout = {
  inset: 16,
  top: 18,
  bottom: 8,
  holeColumn: 40,
  headHeight: 74,
  headPadTop: 8,
  headGap: 8,
  headDot: 32,
  headRing: 2,
  headRingGap: 2,
  namePadX: 2,
  boxPad: 8,
  boxRadius: 20,
  bandRadius: 8,
  /** The band's piece behind the hole number fades over this much sideways scroll. */
  bandFade: 4,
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
  /** A shorter phone squeezes the rows, but never closer to their tiles than this. */
  minRowOverTile: 2,
  tileEdge: 1.5,
  fixedDot: 4,
  fixedDotInset: 3,
  totalsGap: 12,
  totalsHeight: 56,
  totalsInnerGap: 4,
  placeHeight: 18,
  placePadX: 8,
  /** From this many players each column keeps `columnWidth` and the players scroll. */
  scrollFrom: 4,
  columnWidth: 84,
  columnGapShared: 6,
  columnGapScrolling: 4,
  endPad: 8,
  fadeStart: 20,
  fadeEnd: 36,
} as const;

export interface ScoreGridMetrics {
  rowHeight: number;
  rowGap: number;
  tileHeight: number;
  tileRadius: number;
  pillHeight: number;
  pillWidth: number;
  largeTiles: boolean;
  splitBefore: number | null;
  boxHeight: number;
  height: number;
  scrollsVertically: boolean;
  scrollerWidth: number;
  columnWidth: number;
  columnGap: number;
  contentWidth: number;
  scrolls: boolean;
  maxScroll: number;
  snapOffsets: number[];
}

/** On a short phone the rows close up first; only if the card still does not fit does it scroll. */
export function scoreGridMetrics(options: {
  width: number;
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

/** Each edge's fade (0–1) at a scroll offset, so nothing pops at the start of a scroll. */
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
