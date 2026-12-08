// Pure worklets: they run on the UI thread while the gap moves, and in unit tests.

const QUARTER = Math.PI / 2;

/** Half the angle left out at the top so nothing is within `gap` of the circle's top point. */
export function gapHalfAngle(gap: number, radius: number): number {
  'worklet';
  return gap > 0 ? 2 * Math.asin(Math.min(1, gap / (2 * radius))) : 0;
}

export interface GapArcs {
  /** From the gap's right end to 3 o'clock; empty when closed. */
  head: string;
  headOffset: number;
  /** From 3 o'clock round to the gap's left end, or the whole circle when closed. */
  tail: string;
  tailOffset: number;
}

/**
 * The dashed circle (centre `c, c`, radius `r`) with `half` radians left out either side of its
 * top. Its dashes sit where a whole circle's do (that starts at 3 o'clock and runs clockwise), so
 * they stay put while the gap opens and closes and only the ends trim.
 */
export function gapArcs(c: number, r: number, half: number, period: number): GapArcs {
  'worklet';
  const wrap = (d: number) => ((d % period) + period) % period;
  const x = (a: number) => c + r * Math.sin(a);
  const y = (a: number) => c - r * Math.cos(a);
  if (half <= 1e-4) {
    return {
      head: `M${x(QUARTER)} ${y(QUARTER)}`,
      headOffset: 0,
      tail: `M${x(QUARTER)} ${y(QUARTER)} A${r} ${r} 0 1 1 ${x(3 * QUARTER)} ${y(3 * QUARTER)} A${r} ${r} 0 1 1 ${x(QUARTER)} ${y(QUARTER)}`,
      tailOffset: 0,
    };
  }
  const end = 2 * Math.PI - half;
  const from = Math.max(half, QUARTER);
  const large = end - from > Math.PI ? 1 : 0;
  const tail = `M${x(from)} ${y(from)} A${r} ${r} 0 ${large} 1 ${x(end)} ${y(end)}`;
  const tailOffset = wrap(r * (from - QUARTER));
  if (half >= QUARTER) {
    return { head: `M${x(from)} ${y(from)}`, headOffset: 0, tail, tailOffset };
  }
  return {
    head: `M${x(half)} ${y(half)} A${r} ${r} 0 0 1 ${x(QUARTER)} ${y(QUARTER)}`,
    headOffset: wrap(r * (half - QUARTER) + 2 * Math.PI * r),
    tail,
    tailOffset,
  };
}
