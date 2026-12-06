import type { FontWeight, TextRole } from '@/venue/types';

export interface TextVariantSpec {
  role: TextRole;
  weight: FontWeight;
  size: number;
  lineHeight: number;
  caps?: boolean;
  /**
   * The board's own letter-spacing for this style, in points, where it differs from the
   * typeface's (a venue with fixed tracking keeps its own).
   */
  letterSpacing?: number;
}

// The type scale, from recurring styles in the App walkthrough (in CYNC's fonts).
export const textVariants = {
  /** Screen headings, e.g. "Pick your ball": Unbounded 700, 32/36. */
  title: { role: 'display', weight: 700, size: 32, lineHeight: 36 },
  /** The primary button: Unbounded 400, 18/22. */
  button: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  /** The title in the header row, e.g. "Join a round": Unbounded 400, 18/22. */
  header: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  /** A small label button, e.g. "Enable camera": Unbounded 400, 15/20. */
  buttonSmall: { role: 'label', weight: 400, size: 15, lineHeight: 20 },
  /** A digit in a code box: Unbounded 400, 32/36. */
  codeDigit: { role: 'display', weight: 400, size: 32, lineHeight: 36 },
  /** A key of the number pad: Unbounded 400, 26/30. */
  keyDigit: { role: 'display', weight: 400, size: 26, lineHeight: 30 },
  /** Subtitles and running text: Lexend 400, 16/22. */
  body: { role: 'body', weight: 400, size: 16, lineHeight: 22 },
  /** Toasts and secondary text: Lexend 400, 14/20. */
  bodySmall: { role: 'body', weight: 400, size: 14, lineHeight: 20 },
  /** Short status lines, e.g. a wrong code: Lexend 500, 14/20. */
  status: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  /** Typed text in a field, e.g. the name on Your name: Lexend 600, 20. */
  field: { role: 'body', weight: 600, size: 20, lineHeight: 24 },
  /** The colour or player name under a seat ball: Lexend 400, 14/18 (600 when it is picked). */
  seatLabel: { role: 'body', weight: 400, size: 14, lineHeight: 18 },
  seatLabelPicked: { role: 'body', weight: 600, size: 14, lineHeight: 18 },
  /** A name in a player row (Your group), typed or shown: Lexend 600, 18/22. */
  rowName: { role: 'body', weight: 600, size: 18, lineHeight: 22 },
  /** The tag at the end of a player row ("You", "Joined"): Lexend 500, 14/20. */
  rowTag: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  /** Small uppercase labels: Unbounded 700, 12px, 0.06em. */
  caps: { role: 'label', weight: 700, size: 12, lineHeight: 16, caps: true },
  /**
   * A player's initial on a ball dot: Unbounded 700, 12/12. Drawn with `CentredGlyph`, which keeps
   * the font and size but drops the line height and spacing to centre the capital in every font.
   */
  initial: { role: 'display', weight: 700, size: 12, lineHeight: 12, letterSpacing: 0 },
  /** A line that says what to do, e.g. under the tee: Lexend 400, 18/28. */
  lead: { role: 'body', weight: 400, size: 18, lineHeight: 28 },
  /** A heading in the middle of a screen, e.g. "Fix a score": Unbounded 700, 24/28 (-0.5 px). */
  heading: { role: 'display', weight: 700, size: 24, lineHeight: 28, letterSpacing: -0.5 },
  /** A text link, e.g. "Undo changes on hole 3": Lexend 500, 14/20, underlined where used. */
  link: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  /** A small caps cue under a name, e.g. "To putt": Lexend 600, 12/16, 1.8 px. */
  cue: { role: 'body', weight: 600, size: 12, lineHeight: 16, caps: true, letterSpacing: 1.8 },
  /** A name in the round's list: Lexend 500, 16/22 (700 for whoever's turn it is). */
  listName: { role: 'body', weight: 500, size: 16, lineHeight: 22 },
  listNameLive: { role: 'body', weight: 700, size: 16, lineHeight: 22 },
  /** A count in a list (strokes): Unbounded 700, 16/20. */
  listValue: { role: 'display', weight: 700, size: 16, lineHeight: 20, letterSpacing: 0 },
  /** A note before the count (vs par): Lexend 500, 16/20. */
  listNote: { role: 'body', weight: 500, size: 16, lineHeight: 20 },
  /** A sheet's question or statement, e.g. "Adding or removing a player?": Unbounded 700, 24/30. */
  sheetHeading: { role: 'display', weight: 700, size: 24, lineHeight: 30, letterSpacing: 0 },
  /** A sheet's heading: Unbounded 700, 14/18, caps. */
  sheetTitle: {
    role: 'display',
    weight: 700,
    size: 14,
    lineHeight: 18,
    caps: true,
    letterSpacing: 0.9,
  },
  /** Scores: a player's name over their column and the hole numbers: Lexend 500, 12/16. */
  gridLabel: { role: 'body', weight: 500, size: 12, lineHeight: 16 },
  /** The same for whoever's turn it is, and the current hole: Lexend 700. */
  gridLabelBold: { role: 'body', weight: 700, size: 12, lineHeight: 16 },
  /** Strokes on a Scores tile: Unbounded 700, 12 (13 on a 9-hole card). Drawn centred. */
  tileValue: { role: 'display', weight: 700, size: 12, lineHeight: 12, letterSpacing: 0 },
  tileValueLarge: { role: 'display', weight: 700, size: 13, lineHeight: 13, letterSpacing: 0 },
  /** The hole number in the nav's ring: Unbounded 500, 20 (-0.5 px). */
  navNumber: { role: 'display', weight: 500, size: 20, lineHeight: 20, letterSpacing: -0.5 },
} as const satisfies Record<string, TextVariantSpec>;

export type TextVariant = keyof typeof textVariants;
