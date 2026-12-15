export function ordinal(n: number): string {
  const s = n % 100;
  if (s >= 11 && s <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

export function formatCount(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function fieldRankLabel(place: number): string {
  return place <= 3 ? ordinal(place) : `#${formatCount(place)}`;
}

export function parLabel(v: number): string {
  if (v === 0) return 'Par';
  return v < 0 ? `−${-v}` : `+${v}`;
}

export function parSaid(v: number): string {
  if (v === 0) return 'on par';
  return `${Math.abs(v)} ${v < 0 ? 'under' : 'over'} par`;
}

export function strokes(n: number): string {
  return `${n} ${n === 1 ? 'stroke' : 'strokes'}`;
}
