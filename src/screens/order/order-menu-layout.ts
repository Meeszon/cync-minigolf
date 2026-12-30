import type { TicketSize } from '@/components/ticket/ticket-layout';
import { layout, spacing } from '@/theme/layout';

export const orderRhythm = { item: spacing.sm, near: spacing.lg, section: spacing.xxxl } as const;

const PILL_ABOVE_NAV = orderRhythm.near;

export const menuLayout = {
  belowHeader: orderRhythm.section,
  nav: {
    fadeGone: -42,
    fadeFull: 94,
    pill: PILL_ABOVE_NAV,
    listEnd: PILL_ABOVE_NAV + layout.buttonHeight + orderRhythm.section,
  },
  status: { indent: 6, height: 59, lineGap: 4, tileGap: 12 },
  tile: { size: 64, top: 2, radius: 20, picture: 56, icon: 26 },
  badge: { size: 24, padX: 7, offset: -4 },
  segments: { above: orderRhythm.section, below: orderRhythm.near },
  sticky: { aboveTabs: orderRhythm.item, fade: 48, grows: 40 },
  pill: { padLeft: 8, padRight: 22, gap: 12, count: 40, countPad: 10 },
} as const;

export const itemCardLayout = {
  height: 96,
  radius: 24,
  gap: orderRhythm.item,
  pad: 12,
  picture: 72,
  smallPicture: 48,
  narrow: { below: 350, picture: 48 },
  pictureSink: 4,
  detailGap: 2,
  priceGap: 4,
  wasGap: 8,
  stepper: { button: 40, count: 30, icon: 16 },
} as const;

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
} as const;
