import type { MaskStop } from '@/components/css-mask';

import type { Edges } from './edge-fade';

export type Stop = readonly [y: number, alpha: number];

const STEPS = 14;

/** Cosine-eased alpha from `from` at y0 to `to` at y1, as the native fades draw it. */
export function cosineRamp(y0: number, y1: number, from: number, to: number): Stop[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const eased = (1 - Math.cos((Math.PI * i) / STEPS)) / 2;
    return [y0 + ((y1 - y0) * i) / STEPS, from + (to - from) * eased] as const;
  });
}

/** `FadeEdges` down a box of any height: bottom stops are lengths from the box's bottom. */
export function edgeFadeStops({ topGone = 0, topFull, bottomGone, bottomFull }: Edges): MaskStop[] {
  const fromBottom = ([d, alpha]: Stop): MaskStop => [`calc(100% - ${d}px)`, alpha];
  return [
    [0, 0],
    ...cosineRamp(topGone, topFull, 0, 1),
    ...cosineRamp(bottomFull, bottomGone, 1, 0).map(fromBottom),
    ['100%', 0],
  ];
}

/** `FadeEdges` down a box `height` high whose top is at `top`. */
export function screenFadeStops(edges: Edges, top: number, height: number): Stop[] {
  const { topGone = 0, topFull, bottomGone, bottomFull } = edges;
  return [
    [top, 0],
    ...cosineRamp(top + topGone, top + topFull, 0, 1),
    ...cosineRamp(top + height - bottomFull, top + height - bottomGone, 1, 0),
    [top + height, 0],
  ];
}

function alphaAt(stops: readonly Stop[], y: number): number {
  if (stops.length === 0 || y <= stops[0][0]) return stops[0]?.[1] ?? 0;
  for (let i = 1; i < stops.length; i++) {
    const [y1, a1] = stops[i];
    if (y <= y1) {
      const [y0, a0] = stops[i - 1];
      return y1 === y0 ? a1 : a0 + ((a1 - a0) * (y - y0)) / (y1 - y0);
    }
  }
  return stops[stops.length - 1][1];
}

/** The stops between lo and hi, with their values at both ends. */
export function clipStops(stops: readonly Stop[], lo: number, hi: number): Stop[] {
  if (hi <= lo) return [];
  const inside = stops.filter(([y]) => y > lo && y < hi);
  const end: Stop[] = Number.isFinite(hi) ? [[hi, alphaAt(stops, hi)]] : [];
  return [[lo, alphaAt(stops, lo)], ...inside, ...end];
}

export interface MenuMaskShape {
  edges: Edges;
  /** The window's. */
  height: number;
  scrollY: number;
  tabsTop: number;
  strength: number;
  aboveTabs: number;
  tabs: number;
  fade: number;
  seam: number;
}

/**
 * The menu mask down the content: the screen's fades above the tabs, nothing from just above them
 * to their bottom, the fade under them (as strong as `strength`), then the screen's fades again.
 */
export function menuMaskStops(shape: MenuMaskShape): Stop[] {
  const { edges, height, scrollY, tabsTop, strength, aboveTabs, tabs, fade, seam } = shape;
  const screen = screenFadeStops(edges, scrollY, height);
  const above = tabsTop - aboveTabs;
  const bandTop = tabsTop + tabs;
  const below = bandTop + fade - seam;
  const band = cosineRamp(bandTop, bandTop + fade, 0, 1).map(([y, a]): Stop => [
    y,
    a + (1 - strength) * (1 - a),
  ]);
  return [
    ...clipStops(screen, 0, above),
    [Math.max(0, above), 0],
    [bandTop, 0],
    ...clipStops(band, bandTop, below),
    ...clipStops(screen, below, Infinity),
  ];
}
