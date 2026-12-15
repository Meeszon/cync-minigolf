import type { TicketSize } from '../order/order-menu-layout';

// Artboard points; tops are measured under the safe area, bottoms above it.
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
  /** Seconds after the coupon has landed. */
  primaryDelay: 0.06,
  secondaryDelay: 0.12,
  laterTitleAbove: 50,
  lineGap: 8,
  /** Order's Free drink card, grown for the moment; as wide as Order's. */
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
  /** Over the part right of the stub, `bleed` past its top and bottom, leaning back `skew` degrees. */
  sheen: { width: 60, from: -80, bleed: 20, skew: 20 },
} as const;

// The same in every venue. OPEN: Hole in one colours per venue.
export const holeInOneColors = {
  dim: 'rgb(7,22,12)',
  paper: '#FFFFFF',
  onDim: '#FFFFFF',
  onDimSoft: 'rgba(255,255,255,0.85)',
  ink: '#16201A',
  muted: '#5C6B61',
  sheen: 'rgba(110,176,245,0.35)',
} as const;
