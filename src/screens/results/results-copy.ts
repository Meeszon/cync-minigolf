import { formatNumber, formatSigned } from '@/format';
import { t } from '@/copy';

export function fieldRankLabel(place: number): string {
  return place <= 3 ? t().common.ordinal(place) : `#${formatNumber(place)}`;
}

export function parLabel(v: number): string {
  return formatSigned(v, 'Par');
}

export function parSaid(v: number): string {
  if (v === 0) return 'on par';
  return `${Math.abs(v)} ${v < 0 ? 'under' : 'over'} par`;
}

export function strokes(n: number): string {
  return `${n} ${n === 1 ? 'stroke' : 'strokes'}`;
}
