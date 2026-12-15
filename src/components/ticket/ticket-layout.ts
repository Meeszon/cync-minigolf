import type { TextVariant } from '@/theme/typography';

import type { TicketShape } from './ticket-shape';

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

// The same in every venue. OPEN: Hole in one colours per venue.
export const ticketColors = {
  paper: '#FFFFFF',
  ink: '#16201A',
  muted: '#5C6B61',
  dash: '#9AA59E',
} as const;
