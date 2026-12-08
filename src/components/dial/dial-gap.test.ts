import { gapArcs, gapHalfAngle } from './dial-gap';

const C = 150;
const R = 148;
const PERIOD = 5;

/** The numbers in a path string, in order. */
const numbers = (d: string) => (d.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);

const at = (a: number) => [C + R * Math.sin(a), C - R * Math.cos(a)];

/** Where in the dash pattern each angle of the circle falls (mod the period). */
function phaseAt(half: number, angle: number): number {
  const arcs = gapArcs(C, R, half, PERIOD);
  const quarter = Math.PI / 2;
  const wrap = (d: number) => ((d % PERIOD) + PERIOD) % PERIOD;
  // Closed: one arc from 3 o'clock, so angles above it come at the end.
  if (half === 0) return wrap(R * ((angle - quarter + 2 * Math.PI) % (2 * Math.PI)));
  const fromHead = angle < quarter;
  const start = fromHead ? half : Math.max(half, quarter);
  const offset = fromHead ? arcs.headOffset : arcs.tailOffset;
  return wrap(offset + R * (angle - start));
}

describe('gapHalfAngle', () => {
  it('leaves out nothing within the gap of the top point', () => {
    const half = gapHalfAngle(82, 150);
    expect(2 * 150 * Math.sin(half / 2)).toBeCloseTo(82);
  });

  it('is zero without a gap and at most half a turn', () => {
    expect(gapHalfAngle(0, 150)).toBe(0);
    expect(gapHalfAngle(1000, 150)).toBeCloseTo(Math.PI);
  });
});

describe('gapArcs', () => {
  it('draws the whole circle from 3 o’clock when closed', () => {
    const arcs = gapArcs(C, R, 0, PERIOD);
    const n = numbers(arcs.tail);
    expect(n[0]).toBeCloseTo(C + R);
    expect(n[1]).toBeCloseTo(C);
    expect(n.at(-2)).toBeCloseTo(C + R);
    expect(n.at(-1)).toBeCloseTo(C);
    expect(numbers(arcs.head)).toHaveLength(2);
    expect(arcs.tailOffset).toBe(0);
  });

  it('ends at the two sides of the gap when open', () => {
    const half = 0.3;
    const arcs = gapArcs(C, R, half, PERIOD);
    const head = numbers(arcs.head);
    const tail = numbers(arcs.tail);
    const [rx, ry] = at(half);
    const [lx, ly] = at(2 * Math.PI - half);
    expect(head[0]).toBeCloseTo(rx);
    expect(head[1]).toBeCloseTo(ry);
    expect(tail.at(-2)).toBeCloseTo(lx);
    expect(tail.at(-1)).toBeCloseTo(ly);
    // The long way round: large-arc flag 1, clockwise.
    expect(tail.slice(5, 7)).toEqual([1, 1]);
  });

  it('keeps every dash where it was as the gap opens', () => {
    const angles = [0.35, 1, 1.6, 2.5, 4, 5.5, 5.9];
    for (const angle of angles) {
      const closed = phaseAt(0, angle);
      for (const half of [0.05, 0.2, 0.34]) {
        expect(phaseAt(half, angle)).toBeCloseTo(closed);
      }
    }
  });

  it('keeps the dashes put past 3 o’clock too', () => {
    expect(phaseAt(2, 3)).toBeCloseTo(phaseAt(0, 3));
    expect(numbers(gapArcs(C, R, 2, PERIOD).head)).toHaveLength(2);
  });
});
