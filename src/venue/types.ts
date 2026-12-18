import type { CourseId } from '@/domain';
import type { BallFontFace, FontFace } from '@/theme/fonts/font-faces';

export type VenueId = 'cync' | 'par' | 'tapins' | 'sandvalley';

export type FontWeight = 400 | 500 | 600 | 700;

export type TextRole = 'display' | 'figures' | 'label' | 'body';

export interface Typeface {
  faces: Readonly<Record<FontWeight, FontFace>>;
  tracking: number;
  capsTracking: number;
  fixedTracking?: boolean;
  ballFace?: BallFontFace;
  webFaces?: Readonly<Record<FontWeight, WebFontFace>>;
}

export interface WebFontFace {
  family: string;
  weight: FontWeight;
}

export interface Gradient {
  colors: readonly [string, string, ...string[]];
  positions: readonly [number, number, ...number[]];
}

export interface VenueColors {
  ink: string;
  card: string;
  buttonFill: string;
  buttonEdge: string;
  cupEdge: string;
  cupLip: string;
  momentDim?: string;
  ticketInk?: string;
  ticketMuted?: string;
  ticketDash?: string;
}

interface VenueLogo {
  source: number;
  width: number;
  height: number;
}

export interface MarkPath {
  d: string;
  evenOdd: boolean;
}

export interface BallMark {
  paths: readonly MarkPath[];
  box: { x: number; y: number; width: number; height: number };
  size: number;
  stroke: number;
}

export interface VenueBall {
  mark: BallMark;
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
  webFontKit?: string;
  logo: VenueLogo;
  ball: VenueBall;
}

interface VenueRules {
  // OPEN: Stroke cap per venue
  strokeCap: number;
  salesTaxPercent: number;
}

export interface VenueFeatures {
  order: boolean;
  coupon: boolean;
  stats: boolean;
}

export type { CourseId };

export interface VenueCourse {
  id: CourseId;
  name: string;
  line: string;
  skill: number;
  pars: readonly number[];
  island: number;
  colors: VenueColors;
  gradients: VenueGradients;
}

export const SKILL_LEVELS = 3;

export interface Venue {
  id: VenueId;
  name: string;
  currency: string;
  brand: VenueBrand;
  rules: VenueRules;
  features: VenueFeatures;
  courses?: readonly VenueCourse[];
}
