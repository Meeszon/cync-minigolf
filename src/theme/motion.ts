/**
 * Motion tokens, from the walkthrough's motion plan (19 Nov): easings as cubic-bezier control
 * points, durations in ms. Rebuilt with Reanimated (src/components/motion/).
 */
export const motion = {
  easing: {
    /** Things arriving or answering a touch. */
    out: [0.23, 1, 0.32, 1],
    /** Things moving from one place to another. */
    move: [0.45, 0, 0.2, 1],
    sheet: [0.32, 0.72, 0, 1],
    /** A small overshoot. */
    pop: [0.34, 1.56, 0.64, 1],
  },
  duration: {
    fast: 160,
    exit: 200,
    base: 280,
    enter: 380,
    swap: 460,
    sheetIn: 500,
    sheetOut: 340,
    travel: 760,
  },
  /** Press feedback: pills scale to .97, round buttons and keys to .95. */
  press: { pill: 0.97, round: 0.95 },
  /**
   * Glide, every view swap: the old content fades out moving `away` px against the way you go
   * (`out` ms); the new fades in from `from` px on the side you go to (`in` ms, from `gap` ms).
   * Titles go half as far.
   */
  glide: { out: 140, in: 260, gap: 80, away: 12, from: 24, title: 0.5 },
  /** Glide under reduced motion: opacity only, out 120 ms, in 180 ms from 60 ms. */
  glideReduced: { out: 120, in: 180, gap: 60 },
  /** The primary button's label swap: the old one fades (100 ms), the new one 160 ms from 80. */
  labelSwap: { out: 100, in: 160, gap: 80 },
  /**
   * A friend dropping in on Your group: their name and tag fade in from 4 px below (450 ms), and
   * their ball comes up from the open seat's 45% (300 ms).
   */
  arrival: { duration: 450, easing: [0.2, 0.8, 0.2, 1], from: 4, ball: 300 },
  /** A toast: in 280 ms (from 8 px below), stays 2.6 s, out 200 ms. */
  toast: { in: 280, hold: 2600, out: 200, from: 8 },
  /** CSS `ease` and `ease-out`, which the walkthrough uses for fades. */
  cssEase: [0.25, 0.1, 0.25, 1],
  cssEaseOut: [0, 0, 0.58, 1],
  /** Reduced motion: what still changes fades over this long (the motion plan). */
  reducedFade: 200,
  /**
   * The round's screen (Scr_ns). The dial: a ball travels 760 ms (`move`), rolling as far as it
   * goes; with two players the ball that just played is parked at next up after 820 ms.
   */
  dial: { travel: 760, park: 820 },
  /** A putt's tumble: one turn (70%) in 760 ms, two in 980 ms; its nudge. */
  putt: { oneTurn: 760, twoTurns: 980, twoTurnChance: 0.3, nudge: 0.03 },
  /** The name under the live ball: on each turn in from 4 px, 360 ms after 240 ms. */
  turnLabel: { duration: 360, delay: 240, from: 4 },
  /** The highlight gliding to the next row: 380 ms plus 50 a row further, at most 620. */
  highlight: { base: 380, perRow: 50, max: 620 },
  /** A row dimming once it is done with the hole, or coming back for a new one. */
  rowFade: 320,
  /**
   * The round starting (teeGo, wVals): the ball is placed, then rolls in 40 ms later, as the tee
   * ring starts its 1226 ms flash. The label comes in 820 ms after the ball was placed; from when
   * it starts rolling, the list comes in at 840 (opacity 420, up from 24 over 560) and at 1660 the
   * tee is gone. The words under the tee fade 260 ms and drop 8 over 360.
   */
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
    textFade: 260,
    textSlide: 360,
    textDrop: 8,
    /** With the sheet up, the ball waits this long after the sheet starts down. */
    afterSheet: 280,
  },
  /** The nav's Number ring: the dashes closing 420 ms, the number rolling 460 ms. */
  navRing: { dashes: 420, number: 460 },
  /** A sheet: up 500 ms, down 340 ms (the sheet curve); the scrim in 400 ms, out 340 ms. */
  sheet: { in: 500, out: 340, scrimIn: 400, scrimOut: 340 },
  /** The instruction sheet comes up this long after Round not started comes in. */
  instructionAuto: 420,
  /** The (i) once the sheet is down: in after 200 ms (opacity 320, up from 8 / .98 over 420). */
  info: { delay: 200, fade: 320, slide: 420, from: 8, scale: 0.98, out: 140 },
  /** The round ended: on to Results this long after. */
  roundEnd: 900,
  /**
   * Fix a score opening and closing (edVals): what goes fades out in 200 ms (CSS ease-out); what
   * comes fades in over 280 ms (`out`), the editor's parts 60 ms after the hole's start to go, and
   * the intro also rises 8 px (and drops 8 as it goes).
   */
  fix: { out: 200, in: 280, delay: 60, lift: 8 },
  /**
   * Hole in one, round the moment (its own timings are its plan, screens/hole-in-one): the dial
   * line fades 300 ms ease-out; the name under the ball fades 220 ms ease-out and drops 6 over
   * 360 on `out`; behind the coupon the list dims to 30% (300 ms ease-out) and the nav goes 48
   * down (420 on `out`, opacity 240 ease-out); the Order tab's dot pops in 320 on `pop`.
   */
  holeInOne: {
    dialFade: 300,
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
} as const;

export type Bezier = readonly [number, number, number, number];
