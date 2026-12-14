import { shadowLayers, tearHoles, ticketOutline } from './ticket-shape';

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

describe('ticketOutline', () => {
  const shape = { width: 290, height: 150, radius: 18, stub: 80, notch: 10, tearGap: 15, hole: 3 };

  it('cuts the notches and the holes', () => {
    const d = ticketOutline(shape);
    expect(d).toContain('H70A10 10 0 0 0 90 0');
    expect(d.match(/M/g)).toHaveLength(9);
  });

  it('drops them when grown for the shadow', () => {
    const d = ticketOutline(shape, -4);
    expect(d).not.toContain('A10 10');
    expect(d.match(/M/g)).toHaveLength(1);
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
