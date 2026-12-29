import { t } from '@/copy';
import type { BallId, GameState, ResultsPlayer } from '@/domain';

interface RaceLine {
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

const STEPS = [
  { upTo: 7, step: 1 },
  { upTo: 14, step: 2 },
  { upTo: 30, step: 5 },
  { upTo: 70, step: 10 },
  { upTo: 140, step: 20 },
];

export function gridStep(span: number): number {
  return STEPS.find(({ upTo }) => span <= upTo)?.step ?? 50;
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
    .sort(
      (a, b) =>
        b.place - a.place ||
        players.findIndex((p) => p.ball === b.ball) - players.findIndex((p) => p.ball === a.ball),
    );

  const words = t().results.race;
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
  const step = gridStep(span);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const grid: RaceView['grid'] = [];
  for (let v = lo; v <= hi; v += step) grid.push({ value: v, label: words.axis(v) });

  const final = players.map((p) => words.player(p.name, p.place, p.total, p.vsPar));
  return {
    holes,
    lo,
    hi,
    step,
    grid,
    lines,
    accessibilityLabel: words.label(final),
  };
}
