/** Artboard points; `nav` is measured up from the top of the nav. */
export const statsLayout = {
  belowHeader: 52,
  headerGone: 160,
  /** The rail ends `listEnd` over the nav, as clear of its fade (`fadeFull`). */
  nav: { fadeGone: -42, fadeFull: 32, listEnd: 32 },
  numbers: {
    bleed: 16,
    labelGap: 10,
    /** Between two numbers at their widest. */
    gutter: 16,
    /** Room for glyphs that reach past their advance (web clips them otherwise). */
    ink: 2,
    /** A display face's baseline, as a fraction of a line as tall as its size: the fit's origin. */
    baseline: 0.875,
  },
  /** The course picker's rows. */
  courseRow: 64,
  courseFlag: 16,
  /** Dynamic Type grows the rail's words this far at most: its rows have a fixed height. */
  maxFontScale: 1.3,
  periodAbove: 32,
  railAbove: 20,
  rail: { radius: 20, pad: 6, gap: 4 },
  row: { height: 60, radius: 12, padLeft: 6, padRight: 14, gap: 12 },
  column: 30,
  line: 2,
  /** Between the rail line and a place number. */
  lineGap: 4,
  /** `overhang`: how far a wide pill may reach past the rail column on each side before it grows. */
  pill: { minWidth: 28, height: 22, padX: 6, overhang: 6 },
  /** Room a place is measured in, wider than any place, so it is never cut short. */
  markStage: 160,
  avatar: 32,
  avatarEdge: 2,
  crown: { width: 16, left: 8, top: -15, edge: 3.5 },
  more: {
    height: 48,
    tail: 40,
    bar: 6,
    barGap: 6,
    bars: ['72%', '48%'],
    dash: [4, 4],
    chevron: 12,
    chevronGap: 4,
  },
} as const;

export const statsColors = {
  line: 'rgba(255,255,255,0.24)',
  dash: 'rgba(255,255,255,0.28)',
  label: 'rgba(255,255,255,0.9)',
  bars: ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.06)'],
} as const;

/** Durations ms; the counts ease out quartically. */
export const statsMotion = {
  count: { delay: 80, duration: 900, tween: 450 },
  settle: { duration: 260, from: 6, dim: 0.3 },
  /** Rows an opened stretch shows grow to their height; Reduce Motion fades them in. */
  grow: { duration: 320 },
} as const;
