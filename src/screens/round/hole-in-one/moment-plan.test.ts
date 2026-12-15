import {
  HOLE_BALL_IN,
  HOLE_CLOSE_AT,
  HOLE_IN_ONE,
  HOLE_RELEASE,
} from '@/components/ball/hole-in-one';

import {
  MOMENT,
  ballAt,
  cupCentreY,
  dimAt,
  momentTimes,
  ringAt,
  type MomentLayout,
} from './moment-plan';

// The artboard: 4 players, the live spot at (195, 246), a 144 ball; the coupon rests at 330, the
// Order tab's centre is (75, 774).
const layout: MomentLayout = {
  ballX: 195,
  ballY: 246,
  radius: 72,
  couponY: 330,
  orderX: 75,
  orderY: 774,
};
const NOT_YET = -1;
const C = Math.sqrt(1 - 0.25);

describe('momentTimes', () => {
  it('times a later hole in one as the walkthrough: the turn passes 3.9 s in', () => {
    const times = momentTimes('later', false);
    expect(times.closeAt).toBeCloseTo(HOLE_CLOSE_AT, 5);
    expect(times.closeAt).toBeCloseTo(1.385, 3);
    // "Hole in one!" 0.1 s after the hole starts to close, held 2.2 s, out over 0.22, then the pass.
    expect(times.passAt).toBeCloseTo(times.closeAt + 0.1 + 2.2 + 0.22, 5);
    expect(times.endAfterPass).toBeCloseTo(0.86, 5);
  });

  it('times the coupon: it rises 0.1 s after the hole starts to close, and waits from 1.12 s', () => {
    const times = momentTimes('coupon', false);
    expect(times.couponAt).toBeCloseTo(times.closeAt + 0.1, 5);
    expect(times.waitAt).toBeCloseTo(times.closeAt + 1.12, 5);
    // It waits for a tap: no pass of its own.
    expect(times.passAt).toBe(Infinity);
    expect(times.passAfterBack).toBeCloseTo(0.5, 5);
    expect(times.dropAfterBack).toBeCloseTo(0.7, 5);
  });

  it('is short under Reduce Motion: the ball fades in 0.2 s, everything else fades', () => {
    const later = momentTimes('later', true);
    expect(later.closeAt).toBeCloseTo(0.2, 5);
    expect(later.passAt).toBeCloseTo(0.2 + 2.2 + 0.2, 5);
    const coupon = momentTimes('coupon', true);
    expect(coupon.waitAt).toBeCloseTo(0.4, 5);
    expect(coupon.passAfterBack).toBeCloseTo(0.2, 5);
  });
});

describe('ballAt', () => {
  it('starts as the dial left it: no hole, resting, facing you, its shadow on', () => {
    expect(ballAt('later', false, 0)).toEqual({
      hole: 0,
      sink: 1,
      look: 0,
      opacity: 1,
      shadow: 1,
    });
  });

  it('opens the hole under it (fully open at 0.3 s, with a little overshoot)', () => {
    expect(ballAt('later', false, HOLE_IN_ONE.openAt).hole).toBe(0);
    expect(ballAt('later', false, 0.3).hole).toBeCloseTo(HOLE_IN_ONE.radius, 5);
    const peak = Math.max(...[0.15, 0.18, 0.2, 0.22].map((t) => ballAt('later', false, t).hole));
    expect(peak).toBeGreaterThan(HOLE_IN_ONE.radius);
    // The shadow goes as the rim shows.
    expect(ballAt('later', false, 0.3).shadow).toBe(0);
  });

  it('looks down into the hole, back up at you, then drops in', () => {
    expect(ballAt('later', false, 0.55).look).toBeCloseTo(0.6, 5);
    expect(ballAt('later', false, 0.9).look).toBeCloseTo(-0.15, 5);
    expect(ballAt('later', false, HOLE_RELEASE).sink).toBe(1);
    expect(ballAt('later', false, HOLE_BALL_IN).sink).toBeCloseTo(HOLE_IN_ONE.inDepth, 5);
    expect(ballAt('later', false, HOLE_BALL_IN + 0.05).opacity).toBe(0);
  });

  it('shuts the hole 0.24 s after it starts to close (a later one)', () => {
    const { closeAt } = momentTimes('later', false);
    expect(ballAt('later', false, closeAt).hole).toBeCloseTo(HOLE_IN_ONE.radius, 5);
    expect(ballAt('later', false, closeAt + 0.24).hole).toBe(0);
  });

  it('keeps the hole open under the rising coupon, and shuts it from 0.62 s to 0.84 s', () => {
    const { closeAt } = momentTimes('coupon', false);
    expect(ballAt('coupon', false, closeAt + 0.5).hole).toBeCloseTo(HOLE_IN_ONE.radius, 5);
    expect(ballAt('coupon', false, closeAt + 0.62).hole).toBeCloseTo(HOLE_IN_ONE.radius, 5);
    expect(ballAt('coupon', false, closeAt + 0.84).hole).toBe(0);
  });

  it('only fades out under Reduce Motion: no hole, no drop, no look', () => {
    const mid = ballAt('later', true, 0.1);
    expect(mid).toMatchObject({ hole: 0, sink: 1, look: 0 });
    expect(mid.opacity).toBeCloseTo(0.5, 5);
    expect(ballAt('later', true, 0.2).opacity).toBe(0);
  });
});

describe('ringAt', () => {
  it('sends a ripple out of the hole as the ball goes in, in the hole’s own size', () => {
    const cy = cupCentreY(layout);
    expect(cy).toBeCloseTo(246 + C * 72, 5);
    expect(ringAt(0, 'later', false, HOLE_BALL_IN - 0.01, layout).opacity).toBe(0);
    const start = ringAt(0, 'later', false, HOLE_BALL_IN, layout);
    expect(start.rx).toBeCloseTo(1.8 * 72, 5);
    expect(start.ry).toBeCloseTo(1.8 * 72 * 0.5, 5);
    expect(start.opacity).toBe(1);
    expect(start.width).toBeCloseTo(3.4 + 1, 5);
    const end = ringAt(0, 'later', false, HOLE_BALL_IN + 0.55, layout);
    expect(end.rx).toBeCloseTo(1.8 * 72 + 55, 5);
    expect(end.opacity).toBe(0);
  });

  it('puffs a small ring as the hole shuts', () => {
    const { closeAt } = momentTimes('later', false);
    const puff = ringAt(1, 'later', false, closeAt + 0.22, layout);
    expect(puff).toMatchObject({ rx: 20, ry: 10, opacity: 1 });
    const coupon = momentTimes('coupon', false);
    expect(ringAt(1, 'coupon', false, coupon.closeAt + 0.84, layout).opacity).toBe(1);
  });

  it('has no ripples under Reduce Motion', () => {
    expect(ringAt(0, 'later', true, 0.2, layout).opacity).toBe(0);
    expect(ringAt(1, 'coupon', true, 0.5, layout).opacity).toBe(0);
  });
});

describe('dimAt', () => {
  it('never dims for a later hole in one', () => {
    expect(dimAt('later', false, 3, NOT_YET)).toBe(0);
  });

  it('dims to 80% as the coupon comes, and lifts after a tap', () => {
    const { closeAt } = momentTimes('coupon', false);
    expect(dimAt('coupon', false, closeAt, NOT_YET)).toBe(0);
    expect(dimAt('coupon', false, closeAt + 0.35, NOT_YET)).toBeCloseTo(MOMENT.dim, 5);
    expect(dimAt('coupon', false, closeAt + 5, 0.05)).toBeCloseTo(MOMENT.dim, 5);
    expect(dimAt('coupon', false, closeAt + 5, 0.65)).toBeCloseTo(0, 5);
  });
});
