import { LOCALE } from './locale';

const MINUS = '−';

const formatters = new Map<string, Intl.NumberFormat>();

// Cached: a NumberFormat is slow to make on Hermes.
export function numberFormat(options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = JSON.stringify(options);
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.NumberFormat(LOCALE.tag, options);
    formatters.set(key, format);
  }
  return format;
}

export const withMinus = (text: string): string => text.replace('-', MINUS);

export function formatNumber(n: number): string {
  return numberFormat({ maximumFractionDigits: 0 }).format(Math.round(n));
}

export function formatPercent(percent: number): string {
  return numberFormat({ style: 'percent', maximumFractionDigits: 0 }).format(percent / 100);
}

export function formatCount(n: number): string {
  const whole = Math.round(n);
  if (whole < 10000) return formatNumber(whole);
  const thousands = numberFormat({ maximumFractionDigits: 1, useGrouping: false });
  return `${thousands.format(whole / 1000)}k`;
}

export function formatSigned(n: number, zero = '0'): string {
  if (n === 0) return zero;
  return `${n < 0 ? MINUS : '+'}${formatNumber(Math.abs(n))}`;
}

export function formatSignedDecimal(n: number): string {
  const tenths = Math.round(n * 10);
  const text = numberFormat({ minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    Math.abs(tenths) / 10,
  );
  if (tenths === 0) return text;
  return `${tenths < 0 ? MINUS : '+'}${text}`;
}
