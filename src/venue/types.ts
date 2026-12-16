import type { CourseId } from '@/domain';
import type { BallFontFace, FontFace } from '@/theme/fonts/font-faces';

export type VenueId = 'cync' | 'par' | 'tapins' | 'sandvalley';

/** Nominal weights; each venue maps them to its own font files (some set heavier). */
export type FontWeight = 400 | 500 | 600 | 700;

/**
 * display: headings. figures: numbers (scores, counts, keys, prices, the ball). label: buttons,
 * short labels, caps. body: running text.
 */
export type TextRole = 'display' | 'figures' | 'label' | 'body';

export interface Typeface {
  faces: Readonly<Record<FontWeight, FontFace>>;
  /** Em. */
  tracking: number;
  /** Em, for uppercase text. */
  capsTracking: number;
  /** The venue's tracking wins over a text style's own (Tap Ins sets it `!important`). */
  fixedTracking?: boolean;
  /** For putt counts and initials on a ball, when not the 700 face (Unbounded prints at 800). */
  ballFace?: BallFontFace;
  /** Web only: faces of the brand's `webFontKit`, per weight; `faces` stand in without it. */
  webFaces?: Readonly<Record<FontWeight, WebFontFace>>;
}

/** A family and weight served by a hosted font stylesheet. */
export interface WebFontFace {
  family: string;
  weight: FontWeight;
}

/** Top to bottom; `positions` run 0–1, one per colour. */
export interface Gradient {
  colors: readonly [string, string, ...string[]];
  positions: readonly [number, number, ...number[]];
}

export interface VenueColors {
  /** The venue colour on white, e.g. the white primary button's label. */
  ink: string;
  card: string;
  buttonFill: string;
  buttonEdge: string;
  cupEdge: string;
  cupLip: string;
}

interface VenueLogo {
  /** A monochrome SVG, tinted when drawn. */
  source: number;
  /** For the aspect ratio. */
  width: number;
  height: number;
}

/** SVG path data in the artwork's own units. */
export interface MarkPath {
  d: string;
  evenOdd: boolean;
}

/** Drawn in the player's ball colour. */
export interface BallMark {
  paths: readonly MarkPath[];
  /** Centres and sizes the mark, in artwork units. */
  box: { x: number; y: number; width: number; height: number };
  /** The box's longest side as a fraction of the ball's diameter. */
  size: number;
  /** Artwork units; thickens thin lines at ball size. */
  stroke: number;
}

export interface VenueBall {
  mark: BallMark;
  /** On the flat seat ball a 3D ball turns into. */
  seatMark: BallMark;
}

interface VenueGradients {
  ground: Gradient;
  sheet: Gradient;
}

interface VenueBrand {
  appName: string;
  colors: VenueColors;
  gradients: VenueGradients;
  type: Readonly<Record<TextRole, Typeface>>;
  /** A hosted font stylesheet (an Adobe Fonts kit) the web app links; its files are never bundled. */
  webFontKit?: string;
  logo: VenueLogo;
  ball: VenueBall;
}

/** Course and par come with the round from the round service. */
interface VenueRules {
  strokeCap: number;
  salesTaxPercent: number;
}

export interface VenueFeatures {
  order: boolean;
  coupon: boolean;
  stats: boolean;
}

export type { CourseId };

/** A course of a venue with several (PAR): the round plays the one the balls are put down on. */
export interface VenueCourse {
  id: CourseId;
  name: string;
  line: string;
  /** Of `SKILL_LEVELS`. */
  skill: number;
  /** Per hole, from hole 1. */
  pars: readonly number[];
  /** A transparent cutout; every course's is cropped alike. */
  island: number;
  colors: VenueColors;
  gradients: VenueGradients;
}

export const SKILL_LEVELS = 3;

export interface Venue {
  id: VenueId;
  name: string;
  /** ISO 4217, for prices and the tab. */
  currency: string;
  brand: VenueBrand;
  rules: VenueRules;
  features: VenueFeatures;
  /** Two or more: the phone picks one to show, a tee decides. None: one course and no picker. */
  courses?: readonly VenueCourse[];
}
