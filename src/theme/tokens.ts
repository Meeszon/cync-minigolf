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
} as const;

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
} as const;

/** The primary button's drop shadow. */
export const buttonShadow = '0 6px 16px rgba(0,0,0,0.2)';
