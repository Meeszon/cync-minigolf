import { RESULTS } from '../results-layout';
import { labelWidth, type LeaderboardView } from './leaderboard-view';

export const BOARD = {
  height: 380,
  minHeight: 200,
  stack: 30,
  laneFloor: 20,
  minBars: 40,
  leastBars: 10,
  minBar: 3,
  maxBar: 24,
  barFill: 0.92,
  labelTop: 33,
  labelPad: 5,
  labelOut: 16,
  minHalf: 14,
  flagGap: 8,
  tightGap: 2,
  touchingGap: -6,
  roomyBars: 100,
  minLit: 4,
} as const;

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
  labelShift: number;
  top: number;
  stem: number;
  z: number;
}

interface PlacedFlag {
  x: number;
  labelX: number;
  left: number;
  right: number;
  b: number;
  bot: number;
  top: number;
  index: number;
}

interface BoardLayout {
  bars: BoardBar[];
  flags: BoardFlag[];
}

function labelCentre(x: number, half: number, width: number): number {
  const { labelOut } = BOARD;
  return Math.min(width + labelOut - half, Math.max(half - labelOut, x));
}

function placeFlags(
  view: LeaderboardView,
  xOf: (total: number) => number,
  width: number,
  gap: number,
): PlacedFlag[] {
  const placed: PlacedFlag[] = [];
  view.flags.forEach((flag, index) => {
    const x = xOf(flag.total);
    const half = Math.max(BOARD.minHalf, Math.ceil(labelWidth(flag.label) / 2));
    const labelX = labelCentre(x, half, width);
    const left = Math.min(x - BOARD.minHalf, labelX - half) - BOARD.labelPad;
    const right = Math.max(x + BOARD.minHalf, labelX + half) + BOARD.labelPad;
    const span = (b: number) => [b - 16, b + (flag.players.length - 1) * BOARD.stack + 37];
    const hits = (b: number) =>
      placed.some(
        (p) =>
          left < p.right && p.left < right && span(b)[0] < p.top + gap && p.bot < span(b)[1] + gap,
      );
    const spots = [0, ...placed.map((p) => p.top + 16 + gap)].sort((a, b) => a - b);
    const b = spots.find((s) => !hits(s)) ?? spots[spots.length - 1];
    const [bot, top] = span(b);
    placed.push({ x, labelX, left, right, b, bot, top, index });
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
  const totals = view.hi - view.lo + 1;
  const perBar = Math.ceil(totals / Math.floor(width / BOARD.minBar));
  const nb = Math.ceil(totals / perBar);
  const bw = Math.min(BOARD.maxBar, Math.floor(width / nb));
  const off = Math.floor((width - bw * nb) / 2);
  const binX = (k: number) => off + (nb - 1 - k) * bw;
  const kOf = (t: number) => Math.min(nb - 1, Math.max(0, Math.floor((t - view.lo) / perBar)));
  const xOf = (t: number) => binX(kOf(t)) + Math.floor(bw / 2);

  const fit = (gap: number, bars: number) => {
    const flags = placeFlags(view, xOf, width, gap);
    return laneOver(flags) + bars <= height ? flags : null;
  };
  const placed =
    fit(BOARD.flagGap, BOARD.roomyBars) ??
    fit(BOARD.tightGap, BOARD.minBars) ??
    placeFlags(view, xOf, width, BOARD.touchingGap);
  const lane = laneOver(placed);
  const room = Math.max(BOARD.leastBars, height - lane);
  const bins = Array.from({ length: nb }, (_, k) =>
    view.bins.slice(k * perBar, (k + 1) * perBar).reduce((sum, c) => sum + c, 0),
  );
  const most = Math.max(1, ...bins);
  const lit = kOf(view.litTotal);
  const barHeights = bins.map((c, k) =>
    Math.max(k === lit ? BOARD.minLit : 0, Math.round((c / most) * room * BOARD.barFill)),
  );
  const bars = barHeights.map((h, k) => ({
    lit: k === lit,
    left: binX(k) + 1,
    width: bw - (bw > BOARD.minBar ? 2 : 1),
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
      labelShift: p.labelX - p.x,
      top,
      stem: Math.max(0, barTop - top),
      z: byLift.indexOf(p) + 1,
    };
  });

  return { bars, flags };
}
