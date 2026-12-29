export const statsLayout = {
  belowHeader: 52,
  nav: { fadeGone: -42, fadeFull: 32, listEnd: 32 },
  numbers: {
    bleed: 16,
    labelGap: 10,
    gutter: 16,
    /** Room for glyphs that reach past their advance (web clips them otherwise). */
    ink: 2,
    baseline: 0.875,
  },
  picker: {
    width: 232,
    gap: 8,
    radius: 22,
    pad: 6,
    row: 60,
    rowRadius: 16,
    rowPadLeft: 14,
    rowPadRight: 16,
    rowGap: 12,
    tick: 18,
    from: 0.96,
    shadow: '0 12px 32px rgba(0,0,0,0.28), 0 2px 6px rgba(0,0,0,0.12)',
  },
  maxFontScale: 1.3,
  periodAbove: 32,
  railAbove: 20,
  rail: { radius: 20, pad: 6, gap: 4 },
  row: { height: 60, radius: 12, padLeft: 6, padRight: 14, gap: 12 },
  column: 30,
  line: 2,
  lineGap: 4,
  pill: { minWidth: 28, height: 22, padX: 6, overhang: 6 },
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
  pickerPressed: 'rgba(255,255,255,0.1)',
} as const;

export const statsMotion = {
  count: { delay: 80, duration: 900, tween: 450 },
  settle: { duration: 260, from: 6, dim: 0.3 },
  grow: { duration: 320 },
  picker: { in: 180, out: 140 },
} as const;
