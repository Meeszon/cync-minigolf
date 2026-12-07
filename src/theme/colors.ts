// Colours, opacities and shadows every venue shares; each venue's own colours are in src/venue/venues/.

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

/** A toast's drop shadow. */
export const toastShadow = '0 8px 24px rgba(0,0,0,0.25)';

/** The primary button's drop shadow. */
export const buttonShadow = '0 6px 16px rgba(0,0,0,0.2)';
