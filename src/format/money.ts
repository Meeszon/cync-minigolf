import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { numberFormat, withMinus } from './numbers';

const currency = () => venues[useVenueStore.getState().venueId].currency;

/** In the venue's currency: "$4.50"; `whole` drops the cents ("$0"). */
export function formatMoney(cents: number, { whole = false } = {}): string {
  const digits = whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};
  return numberFormat({ style: 'currency', currency: currency(), ...digits }).format(cents / 100);
}

/** Taken off, as a coupon's line: "−$4.50". */
export function formatMoneyOff(cents: number): string {
  return withMinus(formatMoney(-cents));
}
