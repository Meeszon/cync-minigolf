export const spacing = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 28,
  xxxl: 32,
} as const;

export const radii = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  window: 36,
  pill: 999,
} as const;

export const layout = {
  screenInset: 24,
  buttonHeight: 56,
  iconButtonSize: 44,
  fieldHeight: 64,
  /** Below the safe area (54 on the artboards, whose status bar is 47). */
  headerOffset: 7,
  /** The bottom nav: one geometry on every screen, in a round too. */
  nav: {
    /** The row, and every tab's touch square. */
    height: 72,
    /** How far the row stands above the safe area's bottom (or `minInsets.bottom`, with no home bar). */
    lift: 8,
    icon: 24,
    /** Lucide's own weight, for the centre's + too. */
    iconStroke: 2,
    /** The centre's ring, outer edge; both rings draw their stroke inside their size. */
    ring: 58,
    /** Both rings', rounded to whole device pixels (`ringStroke`). */
    ringStroke: 1.5,
    /** In a round, round the centre's ring: 6 out from it, 1 inside the touch square. */
    progress: { ring: 70, played: 0.75, track: 0.14 },
    dot: 4,
    /** Under the icon's box; Lucide's ink ends 3 inside it, so the dot reads 5 under the icon. */
    dotGap: 2,
    badge: 8,
    /** The coupon dot's centre, up and right of the icon's. */
    badgeOffset: 14,
    /** An unlit icon, and the centre's glyph while a side page is open. */
    dim: 0.6,
    /** Both rings, which keep their ratio: more ink than a glyph, so they step further back. */
    ringDim: 0.4,
    /** A side icon held; the centre shrinks by `motion.press.round`. */
    iconPressed: { scale: 0.96, opacity: 0.7 },
  },
  codeBoxWidth: 64,
  codeBoxHeight: 76,
  codeBoxGap: 14,
  keyHeight: 64,
  keyGap: 8,
  /** Above the safe area (50 on the artboards, 34 of it home bar). */
  buttonBottom: 16,
  seatRingGap: 8,
  seatRingWidth: 2.5,
  seatRingHug: 4,
  rowHeight: 64,
  rowGap: 8,
  rowBall: 40,
  rowBallMark: 21,
  rowPadLeft: 12,
  rowPadRight: 20,
  rowInnerGap: 14,
  listTop: 28,
  listBottom: 16,
  keyboardGap: 6,
  toastGap: 18,
  toastMaxWidth: 300,
} as const;

/** Points on the 390 x 844 artboard. */
export const roundLayout = {
  blockTop: 16,
  blockBottom: 8,
  /** 844 - 54 - 44 - 16 - 114. */
  artboardBlock: 616,
  /** From the block's top, with 6 players. */
  dialTop: -50,
  dialRadius: 380,
  dialCentre: 530,
  spot: 150,
  dialLineWidth: 1.5,
  dialGap: 82,
  freeRoomPerPlayer: 48,
  ball: 144,
  ballScale: { 5: 0.97, 6: 0.93 } as Readonly<Record<number, number>>,
  shadowX: 8,
  shadowY: 12,
  shadowBlur: 7,
  teeRadius: 70,
  teeStroke: 2.5,
  teeStrokeLanded: 4,
  teeDash: [4.62, 6.38] as readonly [number, number],
  labelTop: 240,
  labelNameGap: 12,
  labelCueGap: 8,
  rowHeight: 44,
  rowGap: 4,
  rowRadius: 12,
  rowPad: 12,
  rowInnerGap: 16,
  boxPad: 8,
  boxRadius: 20,
  dot: 28,
  headingInset: 4,
  headingHeight: 20,
  headingGap: 12,
  valueWidth: 44,
  valuePadRight: 16,
  noteWidth: 36,
  chevron: 18,
} as const;

/** Artboard points. */
export const fixLayout = {
  disabled: 0.3,
  stepperButton: 52,
  stepperCircle: 44,
  stepperIcon: 18,
  stepperValue: 34,
  stepperPull: 8,
  /** A list row while fixing, as far as the rail's cards and caption keep their room. */
  rowHeight: 52,
  /** Drawn: no font has a dash on centre. */
  dashWidth: 9,
  dashHeight: 2.5,
  /** The line under an edited score; `below` from the count's middle to its own, clear of − and +. */
  editMark: { width: 10, height: 2, opacity: 0.5, below: 17 },
  dot: 5,
  markOpacity: 0.85,
  markGap: 6,
  introGap: 24,
  rail: {
    pad: 30,
    slot: 76,
    slotHeight: 108,
    card: 64,
    cardHeight: 92,
    radius: 18,
    /** The number's line (line-height 1), the gap, the tag's line: on cards with no tag, 0 tall. */
    numberHeight: 30,
    gap: 8,
    tagHeight: 12,
    tagOpacity: 0.75,
    ring: 1,
    dotInset: 8,
    /** Each card scales to 1 − shrink and fades to 1 − fade over this distance from the centre. */
    fadeOver: 230,
    shrink: 0.3,
    fade: 0.55,
    /** How far past half way the centre goes before the next card takes the colour. */
    nearSlack: 4,
    triangleWidth: 12,
    triangleHeight: 7,
    triangleTop: 22,
    triangleOpacity: 0.9,
    captionHeight: 44,
    captionInset: 32,
  },
} as const;
