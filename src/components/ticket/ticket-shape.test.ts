import { shadowLayers, tearHoles } from './ticket-shape';

describe('tearHoles', () => {
  it('spaces the holes evenly, centred, as clear of the notches as of each other', () => {
    const holes = tearHoles(96, 8, 12, 2.5);
    expect(holes).toEqual([18, 30, 42, 54, 66, 78]);
    const between = 12 - 2 * 2.5;
    expect(holes[0] - 2.5 - 8).toBeGreaterThanOrEqual(between);
    expect(96 - 8 - (holes[holes.length - 1] + 2.5)).toBeGreaterThanOrEqual(between);
  });

  it('gives the moment coupon eight', () => {
    expect(tearHoles(150, 10, 15, 3)).toHaveLength(8);
  });
});

describe('shadowLayers', () => {
  it('builds up to the shadow’s opacity under the ticket', () => {
    const layers = shadowLayers({ y: 8, blur: 11, opacity: 0.16 });
    const total = 1 - layers.reduce((clear, l) => clear * (1 - l.opacity), 1);
    expect(total).toBeCloseTo(0.16, 5);
    expect(layers.every((l) => l.opacity > 0 && l.opacity < 0.16)).toBe(true);
  });
});
