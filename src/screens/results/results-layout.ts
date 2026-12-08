import type { Bezier } from '@/theme/motion';

export const RESULTS = {
  track: { height: 44, gap: 6, bar: 3, barRadius: 2, off: 'rgba(255,255,255,0.24)', fade: 200 },
  buttonTop: 12,
  textButtonTop: 8,
  textButtonHeight: 44,
  headingTop: 8,
  minGrow: 8,
  introTop: 8,
  dot: { size: 28, ring: 2 },
  podium: {
    gap: 8,
    crownGap: 8,
    nameTop: 12,
    scoreTop: 2,
    blockTop: 8,
    blockRadius: 20,
    baseHeight: 14,
    baseOut: 12,
    baseRadius: 8,
    baseShadow: 'inset 0 1px 0 rgba(255,255,255,0.10), 0 10px 22px rgba(0,0,0,0.18)',
    winnerShadow: '0 8px 24px rgba(0,0,0,0.28)',
    faceShadow: '0 6px 16px rgba(0,0,0,0.2)',
    restTop: 12,
    restPad: 8,
    restRowPad: 12,
    restGap: 16,
    restNumber: 14,
    listRadius: 20,
    start: 300,
    step: 950,
    blockGrow: 700,
    grow: [0.33, 0, 0.15, 1] as Bezier,
    faceAfter: 450,
    faceIn: 500,
    rise: 8,
    crownAfter: 380,
    crownIn: 600,
    crownDrop: 10,
    headIn: 700,
    shineAfter: 700,
    shine: 1000,
    shineCurve: [0.45, 0, 0.25, 1] as Bezier,
    fireworksAfter: 300,
  },
  carry: { forward: 560, back: 420 },
  raceAfterLanding: 120,
  swipe: { distance: 48, ratio: 1.5 },
  board: {
    barsRise: 620,
    barsDelay: 60,
    barsReplayDelay: 120,
    stemIn: 380,
    labelIn: 280,
    labelAfter: 100,
    labelRise: 4,
    dropFirst: 620,
    dropStep: 110,
    dropIn: 420,
    dropFrom: 24,
    dropScale: 0.7,
    stemAfterDrop: 160,
    labelAfterDrop: 260,
    bar: 'rgba(255,255,255,0.26)',
    base: 'rgba(255,255,255,0.34)',
    stem: 'rgba(255,255,255,0.7)',
    barRadius: 3,
    axisTop: 6,
    axisHeight: 16,
    captionTop: 4,
    axis: 'rgba(255,255,255,0.62)',
    caption: 'rgba(255,255,255,0.72)',
  },
  race: {
    grid: 'rgba(255,255,255,0.1)',
    par: 'rgba(255,255,255,0.3)',
    axis: 'rgba(255,255,255,0.62)',
    hair: 'rgba(255,255,255,0.4)',
    line: 2.5,
  },
  cover: { from: 24, fadeIn: 300, riseIn: 380, out: 200 },
  closeSheet: { buttonGap: 10, leaveAfter: 120 },
} as const;

export const CROWN_BOX = { width: 36, height: 28 } as const;

export function crownHeight(width: number): number {
  return Math.round((width * CROWN_BOX.height) / CROWN_BOX.width);
}

/** The stage's height before it is measured: the body less the track and the buttons under it. */
export function stageHeightIn(body: number, buttonHeight: number): number {
  const { track, buttonTop, textButtonTop, textButtonHeight } = RESULTS;
  return body - track.height - buttonTop - buttonHeight - textButtonTop - textButtonHeight;
}
