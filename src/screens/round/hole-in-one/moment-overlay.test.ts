import { HOLE_BALL_IN, HOLE_CLOSE_AT } from '@/components/ball/hole-in-one';

import { buttonAt, couponAt, letterAt, lineAt, sheenAt } from './moment-overlay';
import {
  MOMENT,
  ballAt,
  cupCentreY,
  hapticTimes,
  laterRise,
  momentTimes,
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
