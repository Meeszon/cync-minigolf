import { initialOf } from '@/components/ball/initial';
import {
  fieldPlace,
  fieldSize,
  type BallId,
  type GameState,
  type Round,
  type ScoreField,
} from '@/domain';
import { colorsOf } from '@/screens/round/round-view';

export interface ResultsPlayer {
  ball: BallId;
  name: string;
  initial: string;
  fill: string;
  place: number;
  total: number;
  vsPar: number;
  you: boolean;
}

export interface PodiumColumn {
  player: ResultsPlayer;
  face: number;
  ring: number;
  number: 48 | 32;
  width: number;
  height: number;
  pad: number;
  winner: boolean;
}

export interface PodiumView {
  columns: PodiumColumn[];
  rest: ResultsPlayer[];
  rowHeight: number;
  crownWidth: number;
}

const PODIUM_SIZES: Record<number, { f1: number; f2: number; h1: number; w1: number; w2: number; row: number }> = {
  2: { f1: 104, f2: 84, h1: 176, w1: 132, w2: 124, row: 48 },
  3: { f1: 92, f2: 72, h1: 168, w1: 112, w2: 104, row: 48 },
  4: { f1: 88, f2: 68, h1: 156, w1: 112, w2: 104, row: 48 },
  5: { f1: 84, f2: 64, h1: 144, w1: 112, w2: 104, row: 48 },
  6: { f1: 76, f2: 58, h1: 128, w1: 112, w2: 104, row: 46 },
};

const BLOCK_SHARE: Record<number, number> = { 1: 1, 2: 0.72 };

export interface RaceLine {
  ball: BallId;
  fill: string;
  initial: string;
  place: number;
  vsPar: number[];
  totals: number[];
}

export interface RaceView {
  holes: number;
  lo: number;
  hi: number;
  step: number;
  grid: { value: number; label: string }[];
  lines: RaceLine[];
  accessibilityLabel: string;
}

export interface LeaderboardFlag {
  total: number;
  place: number;
  label: string;
  players: ResultsPlayer[];
}

export interface LeaderboardView {
  size: number;
  days: number;
  lo: number;
  hi: number;
  bins: number[];
  flags: LeaderboardFlag[];
  ticks: number[];
  intro: string;
  axisLabel: string;
  accessibilityLabel: string;
}

export interface ResultsView {
  players: ResultsPlayer[];
  headline: string;
  podium: PodiumView;
  race: RaceView;
  leaderboard: LeaderboardView | null;
}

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

function parSaid(v: number): string {
  if (v === 0) return 'on par';
  return `${Math.abs(v)} ${v < 0 ? 'under' : 'over'} par`;
}

function strokes(n: number): string {
  return `${n} ${n === 1 ? 'stroke' : 'strokes'}`;
}

export function resultsPlayers(
  game: GameState,
  round: Round,
  you: BallId | null,
): ResultsPlayer[] {
  return game.ranking.map((entry) => {
    const name = game.players.find((p) => p.ball === entry.ball)?.name ?? '';
    const colorName = round.balls.find((b) => b.id === entry.ball)?.colorName ?? '';
    return {
      ball: entry.ball,
      name,
      initial: initialOf(name),
      fill: colorsOf(colorName).fill,
      place: entry.rank,
      total: entry.total,
      vsPar: entry.vsPar,
      you: entry.ball === you,
    };
  });
}

export function headlineOf(players: readonly ResultsPlayer[]): string {
  const winners = players.filter((p) => p.place === 1);
  if (winners.length === 1) return `${winners[0].name} takes it!`;
  if (winners.length === 2) return `${winners[0].name} and ${winners[1].name} tie!`;
  return 'It’s a tie!';
}

export function podiumOf(players: readonly ResultsPlayer[], fit = 0): PodiumView {
  const n = Math.min(6, Math.max(2, players.length));
  const sizes = PODIUM_SIZES[n];
  const top = players.slice(0, n === 2 ? 2 : 3);
  // Left to right: second, first, third (two players: second, first).
  const order = top.length === 2 ? [1, 0] : [1, 0, 2];
  const h1 = Math.max(sizes.h1 * 0.55, sizes.h1 - fit);
  const columns = order
    .filter((i) => top[i] !== undefined)
    .map((i): PodiumColumn => {
      const player = top[i];
      const winner = player.place === 1;
      const height = Math.round(h1 * (BLOCK_SHARE[player.place] ?? 0.54));
      const face = winner ? sizes.f1 : sizes.f2;
      return {
        player,
        face,
        ring: face >= 80 ? 4 : 3,
        number: winner ? 48 : 32,
        width: winner ? sizes.w1 : sizes.w2,
        height,
        pad: Math.round(Math.min(winner ? 18 : 14, height * 0.12)),
        winner,
      };
    });
  return {
    columns,
    rest: players.slice(top.length),
    rowHeight: sizes.row,
    crownWidth: n >= 6 ? 30 : 36,
  };
}

export function podiumHeight(podium: PodiumView, heading: number): number {
  const crown = Math.round((podium.crownWidth * 28) / 36) + 8;
  const column = Math.max(
    ...podium.columns.map((c) => (c.winner ? crown : 0) + c.face + 12 + 22 + 2 + 20 + 8 + c.height),
  );
  const rest = podium.rest.length > 0 ? 12 + 16 + podium.rest.length * podium.rowHeight : 0;
  return 8 + heading + 8 + column + 14 + rest + 8;
}

/** Points to take off the blocks so the podium step fits in `room`. */
export function fitFor(players: readonly ResultsPlayer[], heading: number, room: number): number {
  return Math.max(0, Math.ceil(podiumHeight(podiumOf(players), heading) - room));
}

export function raceOf(game: GameState, players: readonly ResultsPlayer[]): RaceView {
  const holes = game.scores[0]?.holes.length ?? 0;
  const byBall = new Map(players.map((p) => [p.ball, p]));
  const lines: RaceLine[] = game.scores
    .map((score) => {
      const p = byBall.get(score.ball)!;
      return {
        ball: score.ball,
        fill: p.fill,
        initial: p.initial,
        place: p.place,
        vsPar: [0, ...score.running.map((r) => r.vsPar)],
        totals: [0, ...score.running.map((r) => r.total)],
      };
    })
    // Worst first, so the best line is drawn on top.
    .sort(
      (a, b) =>
        b.place - a.place ||
        players.findIndex((p) => p.ball === b.ball) - players.findIndex((p) => p.ball === a.ball),
    );

  const all = lines.flatMap((l) => l.vsPar);
  let lo = Math.min(0, ...all);
  let hi = Math.max(0, ...all);
  const minSpan = holes > 9 ? 6 : 4;
  if (hi - lo < minSpan) {
    const add = minSpan - (hi - lo);
    lo -= Math.ceil(add / 2);
    hi += Math.floor(add / 2);
  }
  const span = hi - lo;
  const step = span <= 7 ? 1 : span <= 14 ? 2 : span <= 30 ? 5 : 10;
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const grid: RaceView['grid'] = [];
  for (let v = lo; v <= hi; v += step) grid.push({ value: v, label: parLabel(v) });

  const final = players
    .map((p) => `${p.name} ${ordinal(p.place)} with ${strokes(p.total)}, ${parSaid(p.vsPar)}`)
    .join('; ');
  return {
    holes,
    lo,
    hi,
    step,
    grid,
    lines,
    accessibilityLabel: `Strokes against par after every hole. Final: ${final}.`,
  };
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
  // The walkthrough's chart spans ±2.7 deviations.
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
  const intro = `Everyone who played here in the last ${field.days} days.`;
  const said = players
    .map((p) => `${p.name}: ${strokes(p.total)}, ${fieldRankLabel(fieldPlace(field, p.total))} of ${formatCount(size)}`)
    .join('; ');
  return {
    size,
    days: field.days,
    lo,
    hi,
    bins,
    flags,
    ticks,
    intro,
    axisLabel: `Total strokes · ${formatCount(size)} players`,
    accessibilityLabel: `Total strokes of ${formatCount(size)} players here in the last ${field.days} days. ${said}.`,
  };
}

export function resultsView(
  game: GameState,
  round: Round,
  options: { you: BallId | null; field: ScoreField | null; podiumFit?: number },
): ResultsView {
  const players = resultsPlayers(game, round, options.you);
  return {
    players,
    headline: headlineOf(players),
    podium: podiumOf(players, options.podiumFit ?? 0),
    race: raceOf(game, players),
    leaderboard: options.field ? leaderboardOf(options.field, players) : null,
  };
}

export function podiumSaid(p: ResultsPlayer): string {
  return `${p.name}, place ${p.place}, ${strokes(p.total)}`;
}

export function restSaid(p: ResultsPlayer): string {
  return `${p.place}, ${p.name}, ${strokes(p.total)}`;
}
