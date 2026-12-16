import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { numberFormat, withMinus } from './numbers';

const currency = () => venues[useVenueStore.getState().venueId].currency;

export function formatMoney(cents: number, { whole = false } = {}): string {
  const digits = whole ? { minimumFractionDigits: 0, maximumFractionDigits: 0 } : {};
  return numberFormat({ style: 'currency', currency: currency(), ...digits }).format(cents / 100);
}

export function formatMoneyOff(cents: number): string {
  return withMinus(formatMoney(-cents));
}
