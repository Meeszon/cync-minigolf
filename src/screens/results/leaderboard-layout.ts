import { labelWidth, type LeaderboardView } from './results-view';

export const BOARD = {
  height: 380,
  minHeight: 200,
  stack: 30,
  laneFloor: 20,
  minBars: 40,
  barFill: 0.92,
  labelTop: 33,
  labelPad: 5,
  minHalf: 14,
} as const;

export interface BoardBar {
  left: number;
  width: number;
  height: number;
}

export interface BoardFlag {
  index: number;
  x: number;
  top: number;
  stem: number;
  z: number;
}

export interface BoardLayout {
  bars: BoardBar[];
  flags: BoardFlag[];
  ticks: { x: number; label: string }[];
  xOf: (total: number) => number;
}

export function leaderboardLayout(
  view: LeaderboardView,
  width: number,
  height: number,
): BoardLayout {
  const nb = view.hi - view.lo + 1;
  const bw = Math.max(2, Math.floor(width / nb));
  const off = Math.floor((width - bw * nb) / 2);
  const binX = (k: number) => off + (nb - 1 - k) * bw;
  const kOf = (t: number) => Math.min(nb - 1, Math.max(0, t - view.lo));
  const xOf = (t: number) => binX(kOf(t)) + Math.floor(bw / 2);

  // Each flag takes the lowest spot where its balls and label touch no other flag's.
  const placed: { x: number; half: number; b: number; bot: number; top: number; index: number }[] =
    [];
  view.flags.forEach((flag, index) => {
    const x = xOf(flag.total);
    const half = Math.max(BOARD.minHalf, Math.ceil(labelWidth(flag.label) / 2)) + BOARD.labelPad;
    const span = (b: number) => [b - 16, b + (flag.players.length - 1) * BOARD.stack + 37];
    const hits = (b: number) =>
      placed.some(
        (p) => Math.abs(p.x - x) < p.half + half && span(b)[0] < p.top && p.bot < span(b)[1],
      );
    const spots = [0, ...placed.map((p) => p.top + 16)].sort((a, b) => a - b);
    const b = spots.find((s) => !hits(s)) ?? spots[spots.length - 1];
    const [bot, top] = span(b);
    placed.push({ x, half, b, bot, top, index });
  });

  const lane = BOARD.laneFloor + Math.max(0, ...placed.map((p) => p.top));
  const room = Math.max(BOARD.minBars, height - lane);
  const most = Math.max(1, ...view.bins);
  const barHeights = view.bins.map((c) => Math.round((c / most) * room * BOARD.barFill));
  const bars = barHeights.map((h, k) => ({ left: binX(k) + 1, width: bw - 2, height: h }));

  const byLift = [...placed].sort((a, b) => b.b - a.b);
  const flags = placed.map((p) => {
    const n = view.flags[p.index].players.length;
    const top = lane - BOARD.laneFloor - p.b - (n - 1) * BOARD.stack;
    const barTop = height - barHeights[kOf(view.flags[p.index].total)];
    return {
      index: p.index,
      x: p.x,
      top,
      stem: Math.max(0, barTop - top),
      z: byLift.indexOf(p) + 1,
    };
  });

  return {
    bars,
    flags,
    ticks: view.ticks.map((t) => ({ x: xOf(t), label: String(t) })),
    xOf,
  };
}
