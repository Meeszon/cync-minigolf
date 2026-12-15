import type { TicketShape } from '@/components/ticket/ticket-shape';
import { layout, spacing } from '@/theme/layout';
import type { TextVariant } from '@/theme/typography';

/** Order's only vertical steps: between items, from a part to what it leads to, between sections. */
export const orderRhythm = { item: spacing.sm, near: spacing.lg, section: spacing.xxxl } as const;

const PILL_ABOVE_NAV = orderRhythm.near;

/** Artboard points; `nav` is measured up from the top of the nav. */
export const menuLayout = {
  belowHeader: orderRhythm.section,
  headerGone: 160,
  nav: {
    fadeGone: -42,
    fadeFull: 94,
    pill: PILL_ABOVE_NAV,
    /** A section above the pill, whether it shows or not, so the list's end never moves. */
    listEnd: PILL_ABOVE_NAV + layout.buttonHeight + orderRhythm.section,
  },
  status: { indent: 6, height: 59, lineGap: 4, tileGap: 12 },
  tile: { size: 64, top: 2, radius: 20, picture: 56, icon: 26 },
  badge: { size: 24, padX: 7, offset: -4 },
  segments: { above: orderRhythm.section, below: orderRhythm.near },
  /**
   * The tabs stick `aboveTabs` under the header, with the content hidden from there to their
   * bottom; under them it eases back in over `fade`, a fade that grows in over the first `grows` of scroll.
   */
  sticky: { aboveTabs: orderRhythm.item, fade: 48, grows: 40 },
  pill: { padLeft: 8, padRight: 22, gap: 12, count: 40, countPad: 10 },
} as const;

/** The menu cards and the Your order lines are one card. */
export const itemCardLayout = {
  height: 96,
  radius: 24,
  gap: orderRhythm.item,
  pad: 12,
  picture: 72,
  /** The bottle stands this far into the bottom padding. */
  pictureSink: 4,
  detailGap: 2,
  priceGap: 4,
  wasGap: 8,
  stepper: { button: 40, count: 30, icon: 16 },
} as const;

/** The Free drink card at one size: Order's, or the hole-in-one moment's grown one. */
export interface TicketSize extends Omit<TicketShape, 'width'> {
  cup: number;
  mark: number;
  /** The name's text variant; its detail is always `couponLine`. */
  name: TextVariant;
  lineGap: number;
}

/** The same at every size. */
export const ticketParts = {
  shadow: { y: 8, blur: 16, opacity: 0.18 },
  markRight: 16,
  /** From the stub to the words, and from the words to the mark. */
  textGap: 18,
  markGap: 12,
  check: 14,
} as const;

/** The Free drink card: a stub with the cup, the name and its detail, and the mark it fills. */
export const ticketLayout = {
  height: 76,
  radius: 20,
  stub: 64,
  notch: 8,
  tearGap: 12,
  hole: 2.5,
  cup: 32,
  mark: 24,
  name: 'orderLineName',
  lineGap: itemCardLayout.detailGap,
  above: orderRhythm.near,
} as const satisfies TicketSize & { above: number };

export const menuColors = {
  line: 'rgba(255,255,255,0.75)',
  struck: 'rgba(255,255,255,0.65)',
  stepButton: 'rgba(255,255,255,0.14)',
  pillShadow: '0 8px 24px rgba(0,0,0,0.28)',
  ticketDash: '#9AA59E',
} as const;
