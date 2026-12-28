import { RESULTS } from '../results-layout';
import { labelWidth, type LeaderboardView } from './leaderboard-view';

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
  flagGap: 8,
  tightGap: 2,
  roomyBars: 100,
  minLit: 4,
  tickStep: 5,
  tickGap: 8,
} as const;

export type LeaderboardDesign = 'words' | 'numbers';

export function chartHeightIn(stageHeight: number, headHeight: number): number {
  const under = RESULTS.board.axisTop + RESULTS.board.axisHeight;
  const left = stageHeight - headHeight - under - RESULTS.minGrow * 2;
  return Math.min(BOARD.height, Math.max(BOARD.minHeight, left));
}

interface BoardBar {
  lit: boolean;
  left: number;
  width: number;
  height: number;
}

interface BoardFlag {
  index: number;
  x: number;
  top: number;
  stem: number;
  z: number;
}

interface PlacedFlag {
  x: number;
  half: number;
  b: number;
  bot: number;
  top: number;
  index: number;
}

export interface BoardLayout {
  bars: BoardBar[];
  flags: BoardFlag[];
  xOf: (total: number) => number;
}

function placeFlags(
  view: LeaderboardView,
  xOf: (total: number) => number,
  gap: number,
): PlacedFlag[] {
  const placed: PlacedFlag[] = [];
  view.flags.forEach((flag, index) => {
    const x = xOf(flag.total);
    const half = Math.max(BOARD.minHalf, Math.ceil(labelWidth(flag.label) / 2)) + BOARD.labelPad;
    const span = (b: number) => [b - 16, b + (flag.players.length - 1) * BOARD.stack + 37];
    const hits = (b: number) =>
      placed.some(
        (p) =>
          Math.abs(p.x - x) < p.half + half && span(b)[0] < p.top + gap && p.bot < span(b)[1] + gap,
      );
    const spots = [0, ...placed.map((p) => p.top + 16 + gap)].sort((a, b) => a - b);
    const b = spots.find((s) => !hits(s)) ?? spots[spots.length - 1];
    const [bot, top] = span(b);
    placed.push({ x, half, b, bot, top, index });
  });
  return placed;
}

const laneOver = (placed: PlacedFlag[]) =>
  BOARD.laneFloor + Math.max(0, ...placed.map((p) => p.top));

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

  const roomy = placeFlags(view, xOf, BOARD.flagGap);
  const fits = laneOver(roomy) + BOARD.roomyBars <= height;
  const placed = fits ? roomy : placeFlags(view, xOf, BOARD.tightGap);
  const lane = laneOver(placed);
  const room = Math.max(BOARD.minBars, height - lane);
  const most = Math.max(1, ...view.bins);
  const own = kOf(view.about.total);
  const isLit = (k: number) => (view.about.beaten > 0 ? k > own : k === own);
  const barHeights = view.bins.map((c, k) =>
    Math.max(isLit(k) && c > 0 ? BOARD.minLit : 0, Math.round((c / most) * room * BOARD.barFill)),
  );
  const bars = barHeights.map((h, k) => ({
    lit: isLit(k),
    left: binX(k) + 1,
    width: bw - 2,
    height: h,
  }));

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

  return { bars, flags, xOf };
}

interface AxisTick {
  total: number;
  left: number;
  label: string;
}

export function axisTicks(
  { lo, hi }: Pick<LeaderboardView, 'lo' | 'hi'>,
  xOf: BoardLayout['xOf'],
  withUnit: (total: number) => string,
): AxisTick[] {
  const leftOf = (total: number) => xOf(total) - labelWidth(String(total)) / 2;
  const totalsEvery = (step: number): number[] => {
    const totals: number[] = [];
    for (let t = Math.floor(hi / step) * step; t >= lo; t -= step) totals.push(t);
    if (totals.length < 2) return totals;
    const unitEnd = leftOf(totals[0]) + labelWidth(withUnit(totals[0]));
    return unitEnd + BOARD.tickGap <= leftOf(totals[1]) ? totals : totalsEvery(step * 2);
  };
  return totalsEvery(BOARD.tickStep).map((total, i) => ({
    total,
    left: leftOf(total),
    label: i === 0 ? withUnit(total) : String(total),
  }));
}
