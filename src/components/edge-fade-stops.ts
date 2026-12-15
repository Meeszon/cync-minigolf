import type { MaskStop } from './css-mask';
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
