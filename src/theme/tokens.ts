// Tokens every venue shares, read from the App walkthrough (390×844 artboards). Venue-specific
// values live in the venue configs (src/venue/venues/).

/** Text and fills on the ground. White text; secondary text such as subtitles is 85% white. */
export const sharedColors = {
  text: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.85)',
  textTertiary: 'rgba(255,255,255,0.6)',
  /** The primary button: white, with the venue ink as its label. */
  primaryFill: '#FFFFFF',
  /** Text fields on the ground (name fields), and when focused. */
  field: 'rgba(0,0,0,0.16)',
  fieldFocused: 'rgba(0,0,0,0.24)',
  /** The resting ring of a field or code box, and the ring of the one being typed in. */
  fieldRing: 'rgba(255,255,255,0.2)',
  fieldRingActive: '#FFFFFF',
  /** The inset ring of a focused text field (the name field). */
  fieldRingFocused: 'rgba(255,255,255,0.6)',
  /** Placeholder text in a field. */
  placeholder: 'rgba(255,255,255,0.5)',
  /** A player row of someone in the round (Your group): white 10% on the ground. */
  rowJoined: 'rgba(255,255,255,0.10)',
  /** The selection ring round a seat ball (Pick your ball). */
  seatRing: '#FFFFFF',
  /** The dot in an empty code box. */
  placeholderDot: 'rgba(255,255,255,0.3)',
  /** A key of the number pad while pressed. */
  keyPressed: 'rgba(255,255,255,0.12)',
  /** The camera window on the ground, and the grey behind the camera picture. */
  cameraWindow: 'rgba(0,0,0,0.2)',
  cameraBackdrop: '#2A2A2A',
  /** Drop shadows. */
  shadow: '#000000',
  /** Whose turn it is: the light box on their row in the round's list. */
  highlight: 'rgba(255,255,255,0.16)',
  /** The box behind a list of players on the ground (In round, Results). */
  listBox: 'rgba(0,0,0,0.16)',
  /** The dashed dial line the balls roll along (In round). */
  dialLine: 'rgba(255,255,255,0.2)',
  /** The soft shadow under a ball on the dial. */
  ballShadow: 'rgba(0,0,0,0.32)',
  /** The dimmed screen behind a sheet. */
  scrim: 'rgba(0,0,0,0.5)',
  /** A sheet's lit top edge. */
  sheetEdge: 'rgba(255,255,255,0.16)',
  /** Behind a picture or video in a sheet. */
  mediaBackdrop: 'rgba(0,0,0,0.16)',
  /** The circle of a − or + on Fix a score. */
  stepperFill: 'rgba(255,255,255,0.12)',
} as const;

/**
 * Opacities that mark a state: a ball another phone has (taken), the primary button before it
 * can do its job (dimmed: no ball picked yet, no name typed yet), and the ball of an open seat
 * nobody has named yet (Your group).
 */
export const fade = { taken: 0.35, dimmed: 0.45, openSeat: 0.45 } as const;

/** Opacity of a tab in the bottom nav that is not the current one. */
export const inactiveTabOpacity = 0.45;

/** Opacities on the round's screen: the Order and Stats tabs, a row done with the hole, the tee. */
export const roundFade = { tab: 0.7, done: 0.6, tee: 0.5, chevron: 0.8 } as const;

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
  navTab: 56,
  /** The header title's chevron. */
  chevron: 18,
} as const;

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

/** The heat grid's fills: fewer strokes, a brighter tile; a hole in one solid white. */
export const scoresColors = {
  heat1: '#FFFFFF',
  heat2: 'rgba(255,255,255,0.28)',
  heat3: 'rgba(255,255,255,0.15)',
  heat4: 'rgba(255,255,255,0.06)',
  heat5: 'rgba(0,0,0,0.22)',
  /** An empty tile: on the current hole, and on any other. */
  emptyCurrent: 'rgba(255,255,255,0.06)',
  empty: 'rgba(255,255,255,0.03)',
  /** The current hole's band, and the box behind the rows. */
  band: 'rgba(255,255,255,0.16)',
  box: 'rgba(0,0,0,0.16)',
  /** A player's totals while they are still to play the current hole. */
  totalsDim: 0.45,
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

/** A sheet: the floating card over a scrim (the instruction video, later Save my round). */
export const sheetLayout = {
  inset: 10,
  radius: 36,
  padTop: 28,
  padX: 20,
  padBottom: 20,
  /** It starts this far below its own height. */
  hiddenExtra: 60,
  shadow: '0 18px 50px rgba(0,0,0,0.35)',
  /** A large heading (`SheetTitle size="large"`) and the line under it: widest, and their gap. */
  headingMaxWidth: 320,
  lineMaxWidth: 300,
  lineGap: 10,
  /** The instruction video's frame. */
  videoHeight: 220,
  videoRadius: 24,
} as const;

/**
 * Hole in one (the walkthrough's Scr_ns: its hio markup, hioVals and the ticket), artboard points.
 * Positions on the 844 artboard are kept from the safe area's top (47 there) or its bottom (34).
 */
export const holeInOneLayout = {
  /** The coupon's first-of-the-round title box: 170 from the top (123 under the safe area). */
  titleTop: 123,
  /** The title sits 12 into its box (the h2's margin). */
  titleMargin: 12,
  /** The coupon rests with its centre 330 from the top (283 under the safe area). */
  couponCentre: 283,
  /** The line under it: 452 from the top (405 under the safe area), 40 in from each side. */
  subTop: 405,
  subInset: 40,
  /** Order your drink (60 tall) 12 over Keep playing (48), which ends 16 over the safe area. */
  buttonHeight: 60,
  secondaryHeight: 48,
  buttonGap: 12,
  secondaryBottom: 16,
  /** They come in once the coupon has landed: Order your drink after 60 ms, Keep playing 120. */
  primaryDelay: 0.06,
  secondaryDelay: 0.12,
  /** A later one: the title's box 50 over the ball's centre; "Alex aced hole 7" 8 under it. */
  laterTitleAbove: 50,
  lineGap: 8,
  /** The ticket: 290 × 150, radius 18, a stub 80 wide with a half-round notch (10) top and bottom. */
  coupon: {
    width: 290,
    height: 150,
    radius: 18,
    stub: 80,
    notch: 10,
    /** The perforation: 13 dots (1.6) 10 apart, from 18, at x 74. */
    holesX: 74,
    holesFrom: 18,
    holesGap: 10,
    holes: 13,
    hole: 1.6,
    /** The glass on the stub: its 24-unit artwork at 0.3, centred on (37, 75), lines 18 wide. */
    iconX: 37,
    iconScale: 0.3,
    /** The words: from 100 to 16 from the right; the prize 8 under the caps, the line 6 under. */
    textLeft: 100,
    textRight: 16,
    prizeGap: 8,
    useGap: 6,
    shadow: '0 8px 11px rgba(0,0,0,0.16)',
    /** The sheen: a 60 wide band, from 80 left of the paper, skewed -20°. */
    sheenWidth: 60,
    sheenFrom: -80,
    sheenSkew: '-20deg',
  },
  /** The Order tab's dot: 8 across, 10 in from its top right. */
  badge: 8,
  badgeInset: 10,
} as const;

/** Hole in one's colours: the same in every venue (the walkthrough's). */
export const holeInOneColors = {
  /** The screen behind the coupon dims to rgba(7, 22, 12, 0.8). */
  dim: 'rgb(7,22,12)',
  paper: '#FFFFFF',
  /** The title and the line under the coupon, on the dimmed screen (white in every venue). */
  onDim: '#FFFFFF',
  onDimSoft: 'rgba(255,255,255,0.85)',
  ink: '#16201A',
  muted: '#5C6B61',
  perforation: 'rgba(255,255,255,0.55)',
  sheen: 'rgba(110,176,245,0.35)',
} as const;

/** A toast's drop shadow. */
export const toastShadow = '0 8px 24px rgba(0,0,0,0.25)';

/** The primary button's drop shadow. */
export const buttonShadow = '0 6px 16px rgba(0,0,0,0.2)';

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
