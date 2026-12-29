import type { FontWeight, TextRole } from '@/venue/types';

export const maxFontScale = 1.2;

export interface TextVariantSpec {
  role: TextRole;
  weight: FontWeight;
  size: number;
  lineHeight: number;
  caps?: boolean;
  letterSpacing?: number;
}

export const textVariants = {
  title: { role: 'display', weight: 700, size: 32, lineHeight: 36 },
  titleSmall: { role: 'display', weight: 700, size: 30, lineHeight: 36, letterSpacing: -0.4 },
  button: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  header: { role: 'label', weight: 400, size: 18, lineHeight: 22 },
  buttonSmall: { role: 'label', weight: 400, size: 15, lineHeight: 20 },
  codeDigit: { role: 'figures', weight: 400, size: 32, lineHeight: 36 },
  keyDigit: { role: 'figures', weight: 400, size: 26, lineHeight: 30 },
  body: { role: 'body', weight: 400, size: 16, lineHeight: 22 },
  bodySmall: { role: 'body', weight: 400, size: 14, lineHeight: 20 },
  status: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  field: { role: 'body', weight: 600, size: 20, lineHeight: 24 },
  seatLabel: { role: 'body', weight: 400, size: 14, lineHeight: 18 },
  seatLabelPicked: { role: 'body', weight: 600, size: 14, lineHeight: 18 },
  rowName: { role: 'body', weight: 600, size: 18, lineHeight: 22 },
  rowTag: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  caps: { role: 'label', weight: 700, size: 12, lineHeight: 16, caps: true },
  initial: { role: 'display', weight: 700, size: 12, lineHeight: 12, letterSpacing: 0 },
  lead: { role: 'body', weight: 400, size: 18, lineHeight: 28 },
  heading: { role: 'display', weight: 700, size: 24, lineHeight: 28, letterSpacing: -0.5 },
  link: { role: 'body', weight: 500, size: 14, lineHeight: 20 },
  cue: { role: 'body', weight: 600, size: 12, lineHeight: 16, caps: true, letterSpacing: 1.8 },
  listName: { role: 'body', weight: 500, size: 16, lineHeight: 22 },
  listNameLive: { role: 'body', weight: 700, size: 16, lineHeight: 22 },
  listValue: { role: 'figures', weight: 700, size: 16, lineHeight: 20, letterSpacing: 0 },
  listNote: { role: 'body', weight: 500, size: 16, lineHeight: 20 },
  railNumber: { role: 'figures', weight: 700, size: 30, lineHeight: 30, letterSpacing: 0 },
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
  tileValue: { role: 'figures', weight: 700, size: 12, lineHeight: 12, letterSpacing: 0 },
  tileValueLarge: { role: 'figures', weight: 700, size: 13, lineHeight: 13, letterSpacing: 0 },
  couponLine: { role: 'body', weight: 400, size: 13, lineHeight: 18 },
  couponPrize: { role: 'display', weight: 700, size: 26, lineHeight: 30, letterSpacing: 0 },
  momentTitle: { role: 'display', weight: 700, size: 32, lineHeight: 36, letterSpacing: -0.5 },
  aceLine: { role: 'body', weight: 500, size: 14, lineHeight: 16 },
  momentLine: { role: 'body', weight: 400, size: 15, lineHeight: 21 },
  stepHeading: { role: 'display', weight: 700, size: 28, lineHeight: 34, letterSpacing: -0.5 },
  intro: { role: 'body', weight: 400, size: 15, lineHeight: 22 },
  podiumInitial: { role: 'display', weight: 700, size: 24, lineHeight: 28, letterSpacing: 0 },
  podiumFirst: { role: 'figures', weight: 700, size: 48, lineHeight: 48, letterSpacing: -1 },
  podiumPlace: { role: 'figures', weight: 700, size: 32, lineHeight: 36, letterSpacing: -0.5 },
  chartAxis: { role: 'body', weight: 400, size: 12, lineHeight: 16 },
  chartAxisBold: { role: 'body', weight: 600, size: 12, lineHeight: 16 },
  chartValue: { role: 'body', weight: 600, size: 13, lineHeight: 16 },
  navNumber: { role: 'figures', weight: 500, size: 22, lineHeight: 22, letterSpacing: -0.5 },
  orderRow: { role: 'body', weight: 400, size: 15, lineHeight: 20 },
  orderRowBold: { role: 'body', weight: 600, size: 15, lineHeight: 20 },
  orderNoteBold: { role: 'body', weight: 600, size: 13, lineHeight: 18 },
  orderLineName: { role: 'body', weight: 600, size: 16, lineHeight: 21 },
  orderCount: { role: 'figures', weight: 500, size: 15, lineHeight: 20, letterSpacing: 0 },
  cardBrand: { role: 'body', weight: 700, size: 10, lineHeight: 10, letterSpacing: 0 },
  orderSum: { role: 'figures', weight: 700, size: 20, lineHeight: 24, letterSpacing: 0 },
  orderTitle: { role: 'display', weight: 500, size: 24, lineHeight: 34, letterSpacing: 0 },
  itemCount: { role: 'figures', weight: 500, size: 16, lineHeight: 20, letterSpacing: 0 },
  ticketTitle: { role: 'display', weight: 700, size: 18, lineHeight: 22, letterSpacing: 0 },
  pillAmount: { role: 'body', weight: 500, size: 15, lineHeight: 20 },
  statValue: { role: 'figures', weight: 700, size: 29, lineHeight: 29, letterSpacing: -1 },
  statValueLarge: { role: 'figures', weight: 700, size: 42, lineHeight: 42, letterSpacing: -1.5 },
  // Lexend 300 on the board, but the app does not load 300.
  statLabel: { role: 'body', weight: 400, size: 17, lineHeight: 22, letterSpacing: -0.4 },
  statsPlace: { role: 'body', weight: 500, size: 13, lineHeight: 16 },
  statsPlaceMine: { role: 'body', weight: 600, size: 13, lineHeight: 16 },
  statsScore: { role: 'figures', weight: 500, size: 16, lineHeight: 20, letterSpacing: 0 },
  factLabel: { role: 'body', weight: 400, size: 13, lineHeight: 16 },
  factValue: { role: 'figures', weight: 600, size: 20, lineHeight: 24, letterSpacing: 0 },
} as const satisfies Record<string, TextVariantSpec>;

export type TextVariant = keyof typeof textVariants;
