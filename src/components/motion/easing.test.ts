import {
  cubicBezier,
  easeGlide,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  smoothstep,
} from './easing';

describe('easing', () => {
  it('cubic-bezier runs from 0 to 1 and matches the linear curve', () => {
    expect(cubicBezier(0.5, 0, 0.18, 1, 0)).toBe(0);
    expect(cubicBezier(0.5, 0, 0.18, 1, 1)).toBe(1);
    [0.1, 0.4, 0.8].forEach((x) =>
      expect(cubicBezier(0.25, 0.25, 0.75, 0.75, x)).toBeCloseTo(x, 4),
    );
  });

  it('cubic-bezier is monotonic for the ball curves', () => {
    let last = 0;
    for (let x = 0; x <= 1; x += 0.01) {
      const y = easeGlide(x);
      expect(y).toBeGreaterThanOrEqual(last - 1e-9);
      last = y;
    }
  });

  it('cubic-bezier matches the CSS ease-in-out at its midpoint', () => {
    // cubic-bezier(0.42, 0, 0.58, 1) is symmetric, so it passes through (0.5, 0.5).
    expect(cubicBezier(0.42, 0, 0.58, 1, 0.5)).toBeCloseTo(0.5, 4);
  });

  it('cubic ease-out, ease-in-out and smoothstep hit their ends and midpoints', () => {
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(smoothstep(0, 1, 0.5)).toBeCloseTo(0.5);
    expect(smoothstep(0.2, 0.4, 0)).toBe(0);
    expect(smoothstep(0.2, 0.4, 1)).toBe(1);
  });

  it('ease-out-back overshoots and settles at 1', () => {
    expect(easeOutBack(1, 0.7)).toBeCloseTo(1);
    const peak = Math.max(...Array.from({ length: 100 }, (_, i) => easeOutBack(i / 100, 0.7)));
    expect(peak).toBeGreaterThan(1);
  });
});
