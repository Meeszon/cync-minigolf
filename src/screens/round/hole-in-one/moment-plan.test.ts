import {
  HOLE_BALL_IN,
  HOLE_CLOSE_AT,
  HOLE_IN_ONE,
  HOLE_RELEASE,
} from '@/components/ball/hole-in-one';

import {
  MOMENT,
  ballAt,
  buttonAt,
  couponAt,
  cupCentreY,
  dimAt,
  hapticTimes,
  laterRise,
  letterAt,
  lineAt,
  momentTimes,
  ringAt,
  sheenAt,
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

/** Every field of `actual` close to `expected`'s. */
function expectClose(actual: object, expected: Record<string, number>) {
  for (const [key, value] of Object.entries(expected)) {
    expect((actual as Record<string, number>)[key]).toBeCloseTo(value, 5);
  }
}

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

describe('couponAt', () => {
  const { closeAt } = momentTimes('coupon', false);
  const KEEP_PLAYING = false;
  const ORDERED = true;

  it('rises out of the hole, clipped by it, at 80% of its size', () => {
    expect(couponAt(false, closeAt + 0.099, NOT_YET, layout, KEEP_PLAYING).opacity).toBe(0);
    const rising = couponAt(false, closeAt + 0.1001, NOT_YET, layout, KEEP_PLAYING);
    expect(rising.opacity).toBe(1);
    expect(rising.y).toBeCloseTo(cupCentreY(layout) + 82, 0);
    expect(rising.scale).toBeCloseTo(0.8, 5);
    expect(rising.clipped).toBe(true);
  });

  it('tops out just over the ball’s spot, then settles at its place', () => {
    const top = couponAt(false, closeAt + 0.68, NOT_YET, layout, KEEP_PLAYING);
    expect(top.y).toBeCloseTo(246 - 10, 5);
    expect(top.clipped).toBe(false);
    const rest = couponAt(false, closeAt + 1.12, NOT_YET, layout, KEEP_PLAYING);
    expect(rest).toMatchObject({ x: 195, scale: 1, opacity: 1 });
    expect(rest.y).toBeCloseTo(330, 5);
  });

  it('drops into the Order tab after a tap, shrinking and fading at the end', () => {
    const at = (back: number) => couponAt(false, closeAt + 3, back, layout, KEEP_PLAYING);
    expect(at(0)).toMatchObject({ x: 195, y: 330, scale: 1, opacity: 1 });
    const mid = at(0.35);
    expect(mid.x).toBeLessThan(195);
    expect(mid.y).toBeGreaterThan(330);
    const end = at(0.7);
    expect(end.x).toBeCloseTo(75, 5);
    expect(end.y).toBeCloseTo(774, 5);
    expect(end.scale).toBeCloseTo(0.09, 5);
    expect(end.opacity).toBe(0);
  });

  it('fades where it is after Order your drink, with the letters: no flight to the tab', () => {
    const at = (back: number) => couponAt(false, closeAt + 3, back, layout, ORDERED);
    expect(at(0)).toMatchObject({ x: 195, y: 330, scale: 1, opacity: 1 });
    const mid = at(MOMENT.exit / 2);
    expect(mid).toMatchObject({ x: 195, y: 330, scale: 1 });
    expect(mid.opacity).toBeCloseTo(0.5, 5);
    expect(at(MOMENT.exit).opacity).toBe(0);
    expect(at(0.7)).toMatchObject({ x: 195, y: 330, opacity: 0 });
  });

  it('only fades in and out under Reduce Motion, at its place', () => {
    const reduced = momentTimes('coupon', true);
    const fading = couponAt(true, reduced.closeAt + 0.1, NOT_YET, layout, KEEP_PLAYING);
    expect(fading).toMatchObject({ x: 195, y: 330, scale: 1, clipped: false });
    expect(fading.opacity).toBeCloseTo(0.5, 5);
    expect(couponAt(true, 9, 0.1, layout, KEEP_PLAYING).opacity).toBeCloseTo(0.5, 5);
    expect(couponAt(true, 9, 0.1, layout, KEEP_PLAYING).y).toBe(330);
  });
});

describe('letterAt', () => {
  it('bounces each letter of a later one up from the hole, 35 ms apart', () => {
    const { closeAt } = momentTimes('later', false);
    const start = closeAt + 0.1;
    expect(letterAt('later', false, 0, start, NOT_YET, layout).opacity).toBe(0);
    const first = letterAt('later', false, 0, start + 0.05, NOT_YET, layout);
    expect(first.opacity).toBeGreaterThan(0);
    expect(first.y).toBeGreaterThan(0);
    expect(first.rotate).toBeLessThan(0);
    expect(letterAt('later', false, 3, start + 0.1, NOT_YET, layout).opacity).toBe(0);
    // From where the hole is to the rest line: the cup's centre is 20 under the ball's.
    expect(laterRise(layout)).toBeCloseTo(C * 72 + 20, 5);
    const settled = letterAt('later', false, 11, start + 0.5 + 11 * 0.035, NOT_YET, layout);
    expectClose(settled, { opacity: 1, y: 0, scale: 1, rotate: 0 });
  });

  it('lets the letters go up and out after 2.2 s, then the turn passes', () => {
    const times = momentTimes('later', false);
    const exit = times.closeAt + 0.1 + 2.2;
    const gone = letterAt('later', false, 0, exit + 0.22, NOT_YET, layout);
    expectClose(gone, { opacity: 0, y: -14 });
    expect(times.passAt).toBeCloseTo(exit + 0.22, 5);
  });

  it('bounces the coupon’s title from 36 below, and lets it go after a tap', () => {
    const { closeAt } = momentTimes('coupon', false);
    const start = closeAt + 0.86;
    expect(letterAt('coupon', false, 0, start, NOT_YET, layout).opacity).toBe(0);
    expect(letterAt('coupon', false, 0, start + 0.001, NOT_YET, layout).y).toBeCloseTo(36, 0);
    expect(letterAt('coupon', false, 0, start + 0.6, NOT_YET, layout).opacity).toBe(1);
    expect(letterAt('coupon', false, 0, start + 3, 0.22, layout).opacity).toBe(0);
  });

  it('shows a later one’s first letter about 0.2 s after the ball is out of sight, at 60 fps', () => {
    const frames = Array.from({ length: 180 }, (_, i) => i / 60);
    const ballOut = frames.find((t) => ballAt('later', false, t).opacity === 0)!;
    const lettersIn = frames.find(
      (t) => letterAt('later', false, 0, t, NOT_YET, layout).opacity > 0,
    )!;
    expect(ballOut).toBeCloseTo(1.3, 1);
    expect(lettersIn - ballOut).toBeGreaterThan(0.15);
    expect(lettersIn - ballOut).toBeLessThan(0.25);
  });

  it('only fades under Reduce Motion', () => {
    const half = letterAt('later', true, 5, 0.3, NOT_YET, layout);
    expectClose(half, { opacity: 0.5, y: 0, scale: 1, rotate: 0 });
  });
});

describe('lineAt', () => {
  it('brings "Alex aced hole 7" in under the letters, 0.5 s after them', () => {
    const { closeAt } = momentTimes('later', false);
    const start = closeAt + 0.1;
    expect(lineAt('later', false, start + 0.5, NOT_YET).opacity).toBe(0);
    expectClose(lineAt('later', false, start + 0.8, NOT_YET), { opacity: 1, y: 0 });
  });
});

describe('the buttons and the sheen', () => {
  it('brings the buttons in once the coupon has landed, Keep playing 60 ms after', () => {
    const { waitAt } = momentTimes('coupon', false);
    expect(buttonAt(false, 0.06, waitAt + 0.059, NOT_YET, waitAt).opacity).toBe(0);
    expectClose(buttonAt(false, 0.06, waitAt + 0.06 + 0.36, NOT_YET, waitAt), {
      opacity: 1,
      y: 0,
    });
    expect(buttonAt(false, 0.12, waitAt + 0.12, NOT_YET, waitAt).y).toBeCloseTo(14, 5);
    // A tap takes them out again, with the same delays.
    const out = buttonAt(false, 0.06, waitAt + 5, 0.06 + 0.36, waitAt);
    expectClose(out, { opacity: 0, y: 14 });
  });

  it('runs one sheen across the ticket as it lands (none under Reduce Motion)', () => {
    const { waitAt } = momentTimes('coupon', false);
    expect(sheenAt(false, waitAt - 0.01, waitAt, 300).opacity).toBe(0);
    expectClose(sheenAt(false, waitAt, waitAt, 300), { opacity: 1, x: 0 });
    expect(sheenAt(false, waitAt + 0.7, waitAt, 300).x).toBeCloseTo(300, 5);
    expect(sheenAt(true, waitAt + 0.3, waitAt, 300).opacity).toBe(0);
  });
});

describe('hapticTimes', () => {
  it('taps as the ball drops in, then cheers as the title pops', () => {
    const later = hapticTimes('later', false);
    expect(later.ballIn).toBeCloseTo(HOLE_BALL_IN, 5);
    expect(later.title).toBeCloseTo(HOLE_CLOSE_AT + MOMENT.laterText, 5);
    const coupon = hapticTimes('coupon', false);
    expect(coupon.title).toBeCloseTo(HOLE_CLOSE_AT + MOMENT.couponText, 5);
    expect(coupon.title).toBeGreaterThan(coupon.ballIn);
  });

  it('cheers with the letters as they show', () => {
    const { title } = hapticTimes('later', false);
    expect(letterAt('later', false, 0, title - 0.01, NOT_YET, layout).opacity).toBe(0);
    expect(letterAt('later', false, 0, title + 0.05, NOT_YET, layout).opacity).toBeGreaterThan(0);
  });

  it('has no drop under Reduce Motion: only the title, as it fades in', () => {
    const reduced = hapticTimes('coupon', true);
    expect(reduced.ballIn).toBe(Infinity);
    expect(reduced.title).toBeCloseTo(momentTimes('coupon', true).closeAt, 5);
  });
});
