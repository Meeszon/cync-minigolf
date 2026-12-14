import type { FontWeight, TextRole } from '@/venue/types';

export interface TextVariantSpec {
  role: TextRole;
  weight: FontWeight;
  size: number;
  lineHeight: number;
  caps?: boolean;
  /** Only where the board's tracking differs from the typeface's. */
  letterSpacing?: number;
}

export const textVariants = {
  title: { role: 'display', weight: 700, size: 32, lineHeight: 36 },
  titleSmall: { role: 'display', weight: 700, size: 30, lineHeight: 36, letterSpacing: -0.4 },
  button: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  header: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  buttonSmall: { role: 'label', weight: 400, size: 15, lineHeight: 20 },
  codeDigit: { role: 'display', weight: 400, size: 32, lineHeight: 36 },
  keyDigit: { role: 'display', weight: 400, size: 26, lineHeight: 30 },
  body: { role: 'body', weight: 400, size: 16, lineHeight: 22 },
  bodySmall: { role: 'body', weight: 400, size: 14, lineHeight: 20 },
  status: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  field: { role: 'body', weight: 600, size: 20, lineHeight: 24 },
  seatLabel: { role: 'body', weight: 400, size: 14, lineHeight: 18 },
  seatLabelPicked: { role: 'body', weight: 600, size: 14, lineHeight: 18 },
  rowName: { role: 'body', weight: 600, size: 18, lineHeight: 22 },
  rowTag: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  caps: { role: 'label', weight: 700, size: 12, lineHeight: 16, caps: true },
  /** Drawn with `CentredGlyph`, which drops line height and spacing to centre the capital. */
  initial: { role: 'display', weight: 700, size: 12, lineHeight: 12, letterSpacing: 0 },
  lead: { role: 'body', weight: 400, size: 18, lineHeight: 28 },
  heading: { role: 'display', weight: 700, size: 24, lineHeight: 28, letterSpacing: -0.5 },
  link: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  cue: { role: 'body', weight: 600, size: 12, lineHeight: 16, caps: true, letterSpacing: 1.8 },
  listName: { role: 'body', weight: 500, size: 16, lineHeight: 22 },
  listNameLive: { role: 'body', weight: 700, size: 16, lineHeight: 22 },
  listValue: { role: 'display', weight: 700, size: 16, lineHeight: 20, letterSpacing: 0 },
  listNote: { role: 'body', weight: 500, size: 16, lineHeight: 20 },
  railNumber: { role: 'display', weight: 700, size: 30, lineHeight: 30, letterSpacing: 0 },
  railTag: { role: 'body', weight: 600, size: 9, lineHeight: 12, caps: true, letterSpacing: 0.9 },
  introBold: { role: 'body', weight: 600, size: 15, lineHeight: 22 },
  sheetHeading: { role: 'display', weight: 700, size: 24, lineHeight: 30, letterSpacing: 0 },
  sheetTitle: {
    role: 'display',
    weight: 700,
    size: 14,
    lineHeight: 18,
    caps: true,
    letterSpacing: 0.9,
  },
  gridLabel: { role: 'body', weight: 500, size: 12, lineHeight: 16 },
  gridLabelBold: { role: 'body', weight: 700, size: 12, lineHeight: 16 },
  /** Drawn centred. */
  tileValue: { role: 'display', weight: 700, size: 12, lineHeight: 12, letterSpacing: 0 },
  tileValueLarge: { role: 'display', weight: 700, size: 13, lineHeight: 13, letterSpacing: 0 },
  couponCaps: {
    role: 'body',
    weight: 600,
    size: 11,
    lineHeight: 14,
    caps: true,
    letterSpacing: 1.6,
  },
  couponLine: { role: 'body', weight: 400, size: 13, lineHeight: 18 },
  couponPrize: { role: 'display', weight: 700, size: 26, lineHeight: 30, letterSpacing: 0 },
  momentTitle: { role: 'display', weight: 700, size: 32, lineHeight: 36, letterSpacing: -0.5 },
  aceLine: { role: 'body', weight: 500, size: 14, lineHeight: 16 },
  momentLine: { role: 'body', weight: 400, size: 15, lineHeight: 21 },
  stepHeading: { role: 'display', weight: 700, size: 28, lineHeight: 34, letterSpacing: -0.5 },
  intro: { role: 'body', weight: 400, size: 15, lineHeight: 22 },
  /** Drawn with `CentredGlyph`. */
  podiumInitial: { role: 'display', weight: 700, size: 24, lineHeight: 28, letterSpacing: 0 },
  podiumFirst: { role: 'display', weight: 700, size: 48, lineHeight: 48, letterSpacing: -1 },
  podiumPlace: { role: 'display', weight: 700, size: 32, lineHeight: 36, letterSpacing: -0.5 },
  chartAxis: { role: 'body', weight: 400, size: 12, lineHeight: 16 },
  chartAxisBold: { role: 'body', weight: 600, size: 12, lineHeight: 16 },
  chartValue: { role: 'body', weight: 600, size: 13, lineHeight: 16 },
  navNumber: { role: 'display', weight: 500, size: 22, lineHeight: 22, letterSpacing: -0.5 },
  orderRow: { role: 'body', weight: 400, size: 15, lineHeight: 20 },
  orderRowBold: { role: 'body', weight: 600, size: 15, lineHeight: 20 },
  orderNoteBold: { role: 'body', weight: 600, size: 13, lineHeight: 18 },
  orderLineName: { role: 'body', weight: 600, size: 16, lineHeight: 21 },
  orderCount: { role: 'display', weight: 500, size: 15, lineHeight: 20, letterSpacing: 0 },
  /** Drawn with `CentredGlyph`. */
  cardBrand: { role: 'body', weight: 700, size: 10, lineHeight: 10, letterSpacing: 0 },
  orderSum: { role: 'display', weight: 700, size: 20, lineHeight: 24, letterSpacing: 0 },
  orderTitle: { role: 'display', weight: 500, size: 24, lineHeight: 34, letterSpacing: 0 },
  itemCount: { role: 'display', weight: 500, size: 16, lineHeight: 20, letterSpacing: 0 },
  ticketTitle: { role: 'display', weight: 700, size: 18, lineHeight: 22, letterSpacing: 0 },
  pillAmount: { role: 'body', weight: 500, size: 15, lineHeight: 20 },
  statValue: { role: 'display', weight: 700, size: 29, lineHeight: 29, letterSpacing: -1 },
  statValueLarge: { role: 'display', weight: 700, size: 42, lineHeight: 42, letterSpacing: -1.5 },
  /** The board's Lexend 300, which the app does not load. */
  statLabel: { role: 'body', weight: 400, size: 17, lineHeight: 22, letterSpacing: -0.4 },
  statsPlace: { role: 'body', weight: 500, size: 13, lineHeight: 16 },
  statsPlaceMine: { role: 'body', weight: 600, size: 13, lineHeight: 16 },
  statsScore: { role: 'display', weight: 500, size: 16, lineHeight: 20, letterSpacing: 0 },
  /** A course's facts on Pick your course: Skill, Holes, Par. */
  factLabel: { role: 'body', weight: 400, size: 13, lineHeight: 16 },
  factValue: { role: 'display', weight: 600, size: 20, lineHeight: 24, letterSpacing: 0 },
} as const satisfies Record<string, TextVariantSpec>;

export type TextVariant = keyof typeof textVariants;
