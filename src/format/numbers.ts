import { LOCALE } from './locale';

const MINUS = '−';

const formatters = new Map<string, Intl.NumberFormat>();

/** Built once per set of options: a NumberFormat is slow to make on Hermes. */
export function numberFormat(options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = JSON.stringify(options);
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.NumberFormat(LOCALE.tag, options);
    formatters.set(key, format);
  }
  return format;
}

/** A real minus sign in place of the hyphen Intl writes. */
export const withMinus = (text: string): string => text.replace('-', MINUS);

/** Whole, grouped: "1,284". */
export function formatNumber(n: number): string {
  return numberFormat({ maximumFractionDigits: 0 }).format(Math.round(n));
}

/** Grouped up to 9,999; from 10 000 on "12.3k" ("12k" when whole). */
export function formatCount(n: number): string {
  const whole = Math.round(n);
  if (whole < 10000) return formatNumber(whole);
  const thousands = numberFormat({ maximumFractionDigits: 1, useGrouping: false });
  return `${thousands.format(whole / 1000)}k`;
}

/** "−2", "+4", and `zero` for 0 (vs par: "E" on the scorecard, "0" in the stats). */
export function formatSigned(n: number, zero = '0'): string {
  if (n === 0) return zero;
  return `${n < 0 ? MINUS : '+'}${formatNumber(Math.abs(n))}`;
}

/** One decimal, signed: "+5.3", "−0.4", "0.0"; never a signed zero. */
export function formatSignedDecimal(n: number): string {
  const tenths = Math.round(n * 10);
  const text = numberFormat({ minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
    Math.abs(tenths) / 10,
  );
  if (tenths === 0) return text;
  return `${tenths < 0 ? MINUS : '+'}${text}`;
}
