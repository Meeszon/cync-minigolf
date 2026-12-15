/** Easings are cubic-bezier control points, durations ms. Timings: docs/screens/*.md. */
export const motion = {
  easing: {
    out: [0.23, 1, 0.32, 1],
    move: [0.45, 0, 0.2, 1],
    sheet: [0.32, 0.72, 0, 1],
    pop: [0.34, 1.56, 0.64, 1],
  },
  duration: { fast: 160, base: 280, swap: 460 },
  press: { pill: 0.97, round: 0.95 },
  /** Titles go `title` times as far. */
  glide: { out: 140, in: 260, gap: 80, away: 12, from: 24, title: 0.5 },
  /** Reduced motion: opacity only. */
  glideReduced: { out: 120, in: 180, gap: 60 },
  /** A label swapping in place; `gap` counts from the old one starting out. */
  labelSwap: { out: 100, in: 160, gap: 80 },
  arrival: { duration: 450, easing: [0.2, 0.8, 0.2, 1], from: 4, ball: 300 },
  toast: { in: 280, hold: 2600, out: 200, from: 8 },
  /** CSS `ease` and `ease-out`. */
  cssEase: [0.25, 0.1, 0.25, 1],
  cssEaseOut: [0, 0, 0.58, 1],
  reducedFade: 200,
  /** The ground cross-fading to another course's. */
  ground: 700,
  dial: { travel: 760, park: 820 },
  putt: { oneTurn: 760, twoTurns: 980, twoTurnChance: 0.3, nudge: 0.03 },
  /**
   * Who's up comes in as one beat as the ball that played clears the live spot: the name, and while
   * that ball is awaited the tee with the dial's gap. CSS ease-out.
   */
  turnLabel: { duration: 360, delay: 240, from: 4, out: 160, lift: 4 },
  highlight: { base: 380, perRow: 50, max: 620 },
  rowFade: 320,
  start: {
    roll: 40,
    ring: 1226,
    label: 820,
    labelDuration: 420,
    list: 840,
    listFade: 420,
    listSlide: 560,
    listFrom: 24,
    settled: 1660,
    afterSheet: 280,
  },
  /** The tee and its gap go with the landing flash (`start.ring`), or over `out` with no ball. */
  tee: { out: 200 },
  /** The hole number rolling in the nav's ring, and the played arc growing round it (`out`). */
  navRing: { number: 460, progress: 300 },
  /** The lit tab's dot grows from this as it fades in, on `navTab`. */
  navDot: { from: 0.5 },
  /** A nav tab lighting up or dimming, the ring and its glyph with it. CSS ease-out. */
  navTab: 180,
  /** A nav tab pressed and let go. CSS ease-out. */
  navPress: { in: 90, out: 200 },
  toggle: 200,
  sheet: { in: 500, out: 340, scrimIn: 400, scrimOut: 340 },
  instructionAuto: 420,
  roundEnd: 900,
  fix: { out: 200, in: 280, delay: 60, lift: 8 },
  /** The hole picker: docs/screens/fix-score.md › Motion. */
  holePicker: {
    railIn: 300,
    railOut: 180,
    railFrom: -6,
    railScaleIn: 0.96,
    railScaleOut: 0.98,
    /** A card turning white or back as it becomes or stops being the nearest: CSS ease-out. */
    colour: 160,
    dial: { out: 140, in: 280, delay: 170 },
    /** iOS's scroll deceleration per ms, between 'fast' (0.99) and 'normal' (0.998). */
    deceleration: 0.995,
    /** The caption cross-fade: the new one in (`out`) rising `captionDrift`, the old out (CSS ease-out). */
    caption: 200,
    captionOut: 160,
    captionDrift: 4,
    count: { duration: 200, from: -6, opacity: 0.2 },
    /** The edited mark: in widening from `from` of its width, out faster (CSS ease-out). */
    editMark: { in: 180, out: 140, from: 0.4 },
  },
  holeInOne: {
    /** The dial line goes as the hole opens under the ball (0.06–0.30 s) and is back with the pass. */
    dialDelay: 60,
    dialOut: 240,
    dialBack: 300,
    labelFade: 220,
    labelSlide: 360,
    labelDrop: 6,
    listDim: 0.3,
    listFade: 300,
    navAway: 48,
    navSlide: 420,
    navFade: 240,
    badge: 320,
  },
  orderMenu: {
    header: 320,
    status: { title: 60, line: 150, tile: 240, rise: 300, pop: 380, from: 8, scale: 0.8 },
    where: { duration: 260, from: 8 },
    stepper: { fade: 180 },
    pill: { fade: 200, rise: 320, from: 8 },
    ticket: { delay: 120, land: 460, from: -14, scale: 0.97, room: 320, line: 220, lineFrom: 6 },
  },
} as const;

export type Bezier = readonly [number, number, number, number];
