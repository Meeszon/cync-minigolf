/** Spacing steps that recur in the walkthrough (gaps, paddings, margins). */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
} as const;

export const radii = {
  sm: 12,
  md: 16,
  /** Text fields and cards. */
  lg: 20,
  xl: 24,
  /** The camera window on Join a round. */
  window: 36,
  /** Buttons, pills and round icon buttons. */
  pill: 999,
} as const;

export const layout = {
  /** Left and right inset of screen content. */
  screenInset: 24,
  /** The primary button. */
  buttonHeight: 56,
  /** Round icon buttons (help, back). */
  iconButtonSize: 44,
  fieldHeight: 64,
  /**
   * The header row sits this far below the safe area (54 on the 390×844 artboards, whose status
   * bar is 47).
   */
  headerOffset: 7,
  /** The bottom nav: its height, and its centre button. */
  navHeight: 76,
  navCentreSize: 76,
  navTabSize: 64,
  /** The 4-digit code boxes (Join a round). */
  codeBoxWidth: 64,
  codeBoxHeight: 76,
  codeBoxGap: 14,
  /** The number pad. */
  keyHeight: 64,
  keyGap: 8,
  /** The primary button sits this far above the safe area (50 on the artboards, 34 of it home bar). */
  buttonBottom: 16,
  /** The seat ball's selection ring: this far outside the ball, this thick. */
  seatRingGap: 8,
  seatRingWidth: 2.5,
  /** Where the colour ring lands on a picked ball as it turns 3D: ball + 4 (on its outline). */
  seatRingHug: 4,
  /**
   * A player row (Your group): 64 tall, 8 apart, radius 20; the seat ball (40, its mark 21 across)
   * 12 from the left edge, the name 14 after it, 20 from the right edge. The list starts 28 under
   * the heading and ends 16 above the primary button.
   */
  rowHeight: 64,
  rowGap: 8,
  rowBall: 40,
  rowBallMark: 21,
  rowPadLeft: 12,
  rowPadRight: 20,
  rowInnerGap: 14,
  listTop: 28,
  listBottom: 16,
  /** With the keyboard up, a field (or its error line) sits this far above the keyboard. */
  keyboardGap: 6,
  /** A toast sits this far above the primary button. */
  toastGap: 18,
  toastMaxWidth: 300,
} as const;

/**
 * The round's screen (Round not started, In round), from the In round board and the walkthrough
 * (Scr_ns). Points on the 390 x 844 artboard.
 */
export const roundLayout = {
  /** The hole block starts this far under the header row, and ends this far above the nav. */
  blockTop: 16,
  blockBottom: 8,
  /** The hole block's height on the artboard (844 - 54 - 44 - 16 - 114). */
  artboardBlock: 616,
  /** The dial's origin from the block's top, with 6 players. */
  dialTop: -50,
  dialRadius: 380,
  /** The dial's centre and the live spot, below the origin. */
  dialCentre: 530,
  spot: 150,
  /** The dial line's stroke, and the gap round the tee before the round starts. */
  dialLineWidth: 1.5,
  dialGap: 82,
  /** Each player fewer than six frees this much room (one row and its gap). */
  freeRoomPerPlayer: 48,
  /** The ball on the dial, and its size with 5 and 6 players. */
  ball: 144,
  ballScale: { 5: 0.97, 6: 0.93 } as Readonly<Record<number, number>>,
  /** Its shadow: the ball's circle moved right and down, blurred. */
  shadowX: 8,
  shadowY: 12,
  shadowBlur: 7,
  /** The tee circle: radius in a 144 box, stroke and dashes. */
  teeRadius: 70,
  teeStroke: 2.5,
  teeStrokeLanded: 4,
  teeDash: [4.62, 6.38] as readonly [number, number],
  /** The label under the live ball: its top from the origin, the name's margin, the cue's. */
  labelTop: 240,
  labelNameGap: 12,
  labelCueGap: 8,
  /** "Place your golf ball...": this far under the tee circle's edge. */
  waitTextGap: 83,
  /** The (i) in the tee circle, and its icon. */
  infoButton: 80,
  infoIcon: 38,
  /** The list: rows, their gap and radius, the box padding and radius, the dot. */
  rowHeight: 44,
  rowGap: 4,
  rowRadius: 12,
  rowPad: 12,
  rowInnerGap: 16,
  boxPad: 8,
  boxRadius: 20,
  dot: 28,
  /** The list's heading row: its inset, its height (one line of 14/20), and its gap to the box. */
  headingInset: 4,
  headingHeight: 20,
  headingGap: 12,
  /** The strokes column, and the vs par column left of it (pulled into the row's padding). */
  valueWidth: 44,
  valuePadRight: 16,
  noteWidth: 36,
  /** The round's nav: its height, centre column and button, the ring, the side tabs. */
  navHeight: 72,
  navCentreColumn: 140,
  navCentre: 72,
  navRing: 50,
  navRingRadius: 24,
  navRingStroke: 2,
  /** The Order tab's hole-in-one dot: 8 across, 10 in from its top right. */
  orderBadge: 8,
  orderBadgeInset: 10,
  navTab: 56,
  /** The header title's chevron. */
  chevron: 18,
} as const;

/**
 * Fix a score (the walkthrough's edVals / edRow and its markup in Scr_ns): the header's hole
 * stepper, a stepper per row, the intro above the list. Artboard points.
 */
export const fixLayout = {
  /** ‹ and › beside the title: 36 × 44, 2 from it; the title keeps at least 84. */
  stepButton: 36,
  stepGap: 2,
  stepTitleMin: 84,
  stepIcon: 18,
  /** ‹ › and − + that cannot be used. */
  disabled: 0.3,
  /** A row's stepper: − and + 44 (a 36 circle, a 16 icon), the count 30 wide between them. */
  stepperButton: 44,
  stepperCircle: 36,
  stepperIcon: 16,
  stepperValue: 30,
  /** The stepper reaches this far into the row's right padding. */
  stepperPull: 8,
  /** A dash for no strokes, drawn (no font has it on centre). */
  dashWidth: 9,
  dashHeight: 2.5,
  /** The changed dot under the count: 5 px, its centre 14.5 under the count's middle. */
  dot: 5,
  dotBelow: 14.5,
  /** The dot by a fixed count in the reading list: 5 px, 85%, just left of the vs par. */
  markOpacity: 0.85,
  markGap: 6,
  /** The intro: 32 in from the sides, ending 24 above the list; its line at most 300 wide. */
  introInset: 32,
  introGap: 24,
  introTextMax: 300,
  introLineGap: 12,
  introActionGap: 8,
  introActionHeight: 44,
  introActionPadX: 8,
} as const;
