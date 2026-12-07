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
