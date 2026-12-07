import type { BallFontFace, FontFace } from '@/theme/fonts/font-faces';

export type VenueId = 'cync' | 'par' | 'tapins';

/** The nominal weights the designs use. Each venue maps them to its own font files. */
export type FontWeight = 400 | 500 | 600 | 700;

/**
 * Where a text sits in the design:
 * - display: headings and numbers.
 * - label: buttons, short labels and caps.
 * - body: running text.
 */
export type TextRole = 'display' | 'label' | 'body';

export interface Typeface {
  /** The font file per nominal weight. Some venues set their type heavier than the weight says. */
  faces: Readonly<Record<FontWeight, FontFace>>;
  /** Letter-spacing in em. */
  tracking: number;
  /** Letter-spacing in em for uppercase text. */
  capsTracking: number;
  /**
   * The venue's tracking wins over a text style's own (Tap Ins sets its display and label type
   * with `!important` tracking in the walkthrough). Otherwise a style's own spacing from the
   * board wins (TextVariantSpec.letterSpacing).
   */
  fixedTracking?: boolean;
  /**
   * The face a putt count or initial is printed on a ball in (display only), when it is not the
   * 700 face: Unbounded prints at 800, as the walkthrough's glyphArt does.
   */
  ballFace?: BallFontFace;
}

/** A top-to-bottom gradient. `positions` run from 0 to 1, one per colour. */
export interface Gradient {
  colors: readonly [string, string, ...string[]];
  positions: readonly [number, number, ...number[]];
}

export interface VenueColors {
  /** The venue colour on white, e.g. the label of the white primary button. */
  ink: string;
  /** Solid surfaces on the ground: toasts, cards. */
  card: string;
  /** Round icon buttons on the ground. */
  buttonFill: string;
  buttonEdge: string;
  /** The thin turf edge round the cup when a hole opens under a ball (Hole in one). */
  cupEdge: string;
  /** The line of light along the cup's near lip (Hole in one). */
  cupLip: string;
}

export interface VenueLogo {
  /** A monochrome SVG, tinted when drawn. */
  source: number;
  /** The artwork's own size, for its aspect ratio. */
  width: number;
  height: number;
}

/** One path of a mark, as SVG path data in the artwork's own units. */
export interface MarkPath {
  d: string;
  /** Filled even-odd rather than non-zero. */
  evenOdd: boolean;
}

/** A mark printed on a ball, drawn in one colour (the player's ball colour). */
export interface BallMark {
  paths: readonly MarkPath[];
  /** The artwork box the mark is centred and sized by, in the artwork's units. */
  box: { x: number; y: number; width: number; height: number };
  /** How long the box's longest side is on the ball, as a fraction of the ball's diameter. */
  size: number;
  /** An outline in the mark's colour, in artwork units, that thickens thin lines at ball size. */
  stroke: number;
}

/** What the venue prints on the balls. */
export interface VenueBall {
  /** On the 3D ball. */
  mark: BallMark;
  /** On the flat seat ball (Your group, Pick your ball), which a 3D ball turns into. */
  seatMark: BallMark;
}

export interface VenueBrand {
  appName: string;
  colors: VenueColors;
  gradients: {
    /** The screen background. */
    ground: Gradient;
    /** Bottom sheets over the ground. */
    sheet: Gradient;
  };
  type: Readonly<Record<TextRole, Typeface>>;
  logo: VenueLogo;
  ball: VenueBall;
}

/** The venue's game rules. The course and par come with the round from the round service. */
export interface VenueRules {
  /** Strokes after which a ball counts as finished on a hole. */
  strokeCap: number;
}

export interface VenueFeatures {
  order: boolean;
  coupon: boolean;
  stats: boolean;
}

export interface Venue {
  id: VenueId;
  /** The venue's short name, e.g. in the venue switch. */
  name: string;
  brand: VenueBrand;
  rules: VenueRules;
  features: VenueFeatures;
}
