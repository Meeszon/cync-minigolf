const MINUS = '−';

/** "1,284"; from 10 000 on "12.3k" ("12k" when whole). */
export function formatCount(n: number): string {
  const whole = Math.round(n);
  if (whole >= 10000) return `${(whole / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** A round's vs par as the rail shows it: "−2", "0", "+4". */
export function formatVsPar(vsPar: number): string {
  if (vsPar < 0) return `${MINUS}${-vsPar}`;
  return vsPar > 0 ? `+${vsPar}` : '0';
}

/** One decimal: "+5.3", "−0.4", "0.0". */
export function formatAverage(average: number): string {
  const tenths = Math.round(average * 10);
  const text = (Math.abs(tenths) / 10).toFixed(1);
  if (tenths < 0) return `${MINUS}${text}`;
  return tenths > 0 ? `+${text}` : text;
}
