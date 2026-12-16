import type { TicketSize } from '@/components/ticket/ticket-layout';

export const holeInOneLayout = {
  titleTop: 123,
  titleMargin: 12,
  couponCentre: 283,
  subTop: 405,
  subInset: 40,
  buttonHeight: 60,
  secondaryHeight: 48,
  buttonGap: 12,
  secondaryBottom: 16,
  primaryDelay: 0.06,
  secondaryDelay: 0.12,
  laterTitleAbove: 50,
  lineGap: 8,
  coupon: {
    height: 104,
    radius: 24,
    stub: 76,
    notch: 10,
    tearGap: 14,
    hole: 3,
    cup: 40,
    mark: 28,
    name: 'couponPrize',
    lineGap: 4,
  } satisfies TicketSize,
  sheen: { width: 60, from: -80, bleed: 20, skew: 20 },
} as const;

// OPEN: Hole in one colours per venue.
export const holeInOneColors = {
  dim: 'rgb(7,22,12)',
  onDim: '#FFFFFF',
  onDimSoft: 'rgba(255,255,255,0.85)',
  sheen: 'rgba(110,176,245,0.35)',
} as const;
