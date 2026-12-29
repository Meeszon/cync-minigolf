import { t } from '@/copy';

import type { CardBrand, CardEntry, PaymentCard } from './types';

const digitsOf = (text: string) => text.replace(/\D/g, '');

export const brandOf = (number: string): CardBrand =>
  /^[25]/.test(digitsOf(number)) ? 'mastercard' : 'visa';

export const formatCardNumber = (text: string): string =>
  (
    digitsOf(text)
      .slice(0, 16)
      .match(/.{1,4}/g) ?? []
  ).join(' ');

export function formatExpiry(text: string): string {
  let digits = digitsOf(text);
  if (/^[2-9]/.test(digits) || /^\s*1\s*\//.test(text)) digits = `0${digits}`;
  if (digits.length === 6) digits = digits.slice(0, 2) + digits.slice(4);
  digits = digits.slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export const isExpiry = (text: string): boolean => /^(0[1-9]|1[0-2])\/\d{2}$/.test(text);

export function isExpiryToCome(text: string, now = Date.now()): boolean {
  const [month, year] = text.split('/').map(Number);
  return isExpiry(text) && new Date(2000 + year, month).getTime() > now;
}

const isCompleteButExpiry = (entry: CardEntry): boolean =>
  digitsOf(entry.number).length === 16 &&
  /^\d{3}$/.test(entry.cvc.trim()) &&
  /^\d{5}$/.test(entry.zip.trim());

export const isCompleteCard = (entry: CardEntry): boolean =>
  isCompleteButExpiry(entry) && isExpiryToCome(formatExpiry(entry.expires));

export function isOnlyExpiryWrong(entry: CardEntry): boolean {
  const expires = formatExpiry(entry.expires);
  return expires.length === 5 && !isExpiryToCome(expires) && isCompleteButExpiry(entry);
}

// Only these leave the entry: the full number and CVC go no further.
export function cardFrom(entry: CardEntry, id: string): PaymentCard | null {
  if (!isCompleteCard(entry)) return null;
  return {
    id,
    brand: brandOf(entry.number),
    last4: digitsOf(entry.number).slice(-4),
    expires: formatExpiry(entry.expires),
  };
}

export const isSameCard = (a: PaymentCard, b: PaymentCard): boolean =>
  a.brand === b.brand && a.last4 === b.last4 && a.expires === b.expires;

export function cardLabel(card: PaymentCard): string {
  const copy = t().order.card;
  return copy.label(copy.brand[card.brand], card.last4);
}

export const cardEnding = (card: PaymentCard): string => t().order.card.ending(card.last4);
