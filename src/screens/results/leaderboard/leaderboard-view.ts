import { formatNumber } from '@/format';
import { fieldPlace, fieldSize, type ResultsPlayer, type ScoreField } from '@/domain';

import { fieldRankLabel, strokes } from '../results-copy';

interface LeaderboardFlag {
  total: number;
  place: number;
  label: string;
  players: ResultsPlayer[];
}

export interface LeaderboardView {
  size: number;
  lo: number;
  hi: number;
  bins: number[];
  flags: LeaderboardFlag[];
  ticks: number[];
  intro: string;
  axisLabel: string;
  accessibilityLabel: string;
}

/** An estimate; only used to keep two labels apart. */
export function labelWidth(text: string): number {
  let w = 0;
  for (const ch of text) {
    if (/[0-9#]/.test(ch)) w += 8.2;
    else if (ch === ',' || ch === '.' || ch === ' ' || ch === '·') w += 3.6;
    else if (/[A-Z]/.test(ch)) w += 8.6;
    else w += 7.2;
  }
  return Math.ceil(w);
}

export function leaderboardOf(
  field: ScoreField,
  players: readonly ResultsPlayer[],
): LeaderboardView {
  const size = fieldSize(field);
  const mean = size > 0 ? field.totals.reduce((s, t) => s + t.strokes * t.players, 0) / size : 0;
  const sd =
    size > 0
      ? Math.sqrt(field.totals.reduce((s, t) => s + t.players * (t.strokes - mean) ** 2, 0) / size)
      : 1;
  const totals = players.map((p) => p.total);
  const lo = Math.floor(Math.min(mean - 2.7 * sd, Math.min(...totals) - 1));
  const hi = Math.ceil(Math.max(mean + 2.7 * sd, Math.max(...totals) + 1));
  const bins = Array.from({ length: hi - lo + 1 }, () => 0);
  for (const t of field.totals) {
    const k = Math.min(hi, Math.max(lo, t.strokes)) - lo;
    bins[k] += t.players;
  }

  const byTotal = new Map<number, ResultsPlayer[]>();
  for (const p of players) byTotal.set(p.total, [...(byTotal.get(p.total) ?? []), p]);
  const flags: LeaderboardFlag[] = [...byTotal.entries()]
    .sort(([a], [b]) => b - a)
    .map(([total, group]) => {
      const sorted = [...group].sort((a, b) => Number(b.you) - Number(a.you) || a.place - b.place);
      const place = fieldPlace(field, total);
      const you = sorted.some((p) => p.you);
      return {
        total,
        place,
        label: `${you ? 'You · ' : ''}${fieldRankLabel(place)}`,
        players: sorted,
      };
    });

  const ticks: number[] = [];
  for (let t = Math.ceil(lo / 5) * 5; t <= hi; t += 5) ticks.push(t);
  const intro = `Everyone here in the last ${field.days} days.`;
  const said = players
    .map(
      (p) =>
        `${p.name}: ${strokes(p.total)}, ${fieldRankLabel(fieldPlace(field, p.total))} of ${formatNumber(size)}`,
    )
    .join('; ');
  return {
    size,
    lo,
    hi,
    bins,
    flags,
    ticks,
    intro,
    axisLabel: `Total strokes · ${formatNumber(size)} players`,
    accessibilityLabel: `Total strokes of ${formatNumber(size)} players here in the last ${field.days} days. ${said}.`,
  };
}
