import { t } from '@/copy';
import {
  fieldBeaten,
  fieldPlace,
  fieldSize,
  fieldWith,
  type ResultsPlayer,
  type ScoreField,
} from '@/domain';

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
  litTotal: number;
  heading: string;
  intro: string;
  accessibilityLabel: string;
}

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

export function percentBeaten(beaten: number, others: number): number {
  if (beaten === others) return 100;
  return Math.min(99, Math.max(1, Math.round((beaten / others) * 100)));
}

export function leaderboardOf(
  history: ScoreField,
  players: readonly ResultsPlayer[],
): LeaderboardView {
  const words = t().results.leaderboard;
  const field = fieldWith(
    history,
    players.map((p) => p.total),
  );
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
        label: words.flag(words.place(place), you),
        players: sorted,
      };
    });

  const who =
    players.find((p) => p.you) ?? players.reduce((best, p) => (p.total < best.total ? p : best));
  const beaten = fieldBeaten(field, who.total);
  const said = players.map((p) =>
    words.player(p.name, p.total, words.place(fieldPlace(field, p.total)), size),
  );
  return {
    size,
    lo,
    hi,
    bins,
    flags,
    litTotal: who.total,
    ...(fieldSize(history) === 0
      ? { heading: words.firstGroup, intro: words.firstIn(field.days) }
      : beaten > 0
        ? {
            heading: words.result(who.you ? null : who.name, percentBeaten(beaten, size - 1)),
            intro: words.ofPlayers(field.days),
          }
        : { heading: words.everyone(size), intro: words.period(field.days) }),
    accessibilityLabel: words.label(size, field.days, said),
  };
}
