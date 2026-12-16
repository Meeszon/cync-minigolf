import type { TextVariant } from '@/theme/typography';

import type { TicketShape } from './ticket-shape';

export interface TicketSize extends Omit<TicketShape, 'width'> {
  cup: number;
  mark: number;
  name: TextVariant;
  lineGap: number;
}

export const ticketParts = {
  shadow: { y: 8, blur: 16, opacity: 0.18 },
  markRight: 16,
  textGap: 18,
  markGap: 12,
  check: 14,
} as const;

// OPEN: Hole in one colours per venue.
export const ticketColors = {
  paper: '#FFFFFF',
  ink: '#16201A',
  muted: '#5C6B61',
  dash: '#9AA59E',
} as const;
