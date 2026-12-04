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
} as const;

/**
 * Opacities that mark a state: a ball another phone has (taken), the primary button before it
 * can do its job (dimmed: no ball picked yet, no name typed yet), and the ball of an open seat
 * nobody has named yet (Your group).
 */
export const fade = { taken: 0.35, dimmed: 0.45, openSeat: 0.45 } as const;

/** Opacity of a tab in the bottom nav that is not the current one. */
export const inactiveTabOpacity = 0.45;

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
} as const;

export type Bezier = readonly [number, number, number, number];
