import { cosineRamp, edgeFadeStops } from './edge-fade-stops';

describe('edge fade stops', () => {
  it('eases from one alpha to the other along a cosine', () => {
    const ramp = cosineRamp(0, 10, 0, 1);
    expect(ramp[0]).toEqual([0, 0]);
    expect(ramp.at(-1)).toEqual([10, 1]);
    expect(ramp[7][1]).toBeCloseTo(0.5);
  });

  it('places the bottom fade from the bottom of any box', () => {
    const stops = edgeFadeStops({ topGone: 100, topFull: 160, bottomGone: 80, bottomFull: 140 });
    expect(stops[0]).toEqual([0, 0]);
    expect(stops).toContainEqual([100, 0]);
    expect(stops).toContainEqual(['calc(100% - 140px)', 1]);
    expect(stops).toContainEqual(['calc(100% - 80px)', 0]);
    expect(stops.at(-1)).toEqual(['100%', 0]);
  });
});
