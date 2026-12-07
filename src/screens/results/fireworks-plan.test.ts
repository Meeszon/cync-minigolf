import { FIREWORKS, planFireworks, sparkAt, sparkLook, streakAt } from './fireworks-plan';

/** A fixed sequence, so plans are the same every run. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const options = {
  crownX: 187,
  crownY: 240,
  width: 375,
  height: 812,
  safeTop: 50,
  delay: 4000,
  short: false,
  random: seeded(),
};

describe('the fireworks', () => {
  it('opens with five bursts round the crown, then idles', () => {
    const plan = planFireworks(options);
    expect(plan.bursts.slice(0, 5).map((b) => b.at)).toEqual([4.2, 5, 5.8, 6.6, 7.4]);
    expect(plan.bursts.length).toBeGreaterThan(5);
    expect(plan.bursts[5].at).toBeCloseTo((4000 + 4400 + 560) / 1000);
    expect(plan.end).toBeLessThan((4000 + FIREWORKS.idleUntil) / 1000 + 4);
  });

  it('has only three bursts and no idle ones when short', () => {
    expect(planFireworks({ ...options, short: true }).bursts).toHaveLength(3);
  });

  it('keeps every burst on the screen, under the top line', () => {
    for (const b of planFireworks(options).bursts) {
      expect(b.x).toBeGreaterThanOrEqual(FIREWORKS.side);
      expect(b.x).toBeLessThanOrEqual(375 - FIREWORKS.side);
      expect(b.y).toBeGreaterThanOrEqual(50 + FIREWORKS.top);
      expect(b.base).toBeLessThanOrEqual(812);
      expect(b.vx).toHaveLength(FIREWORKS.sparks);
    }
  });

  it('starts every spark at its burst, slowing and falling', () => {
    const b = planFireworks(options).bursts[0];
    expect(sparkAt(b, 0, 0)).toMatchObject({ x: b.x, y: b.y });
    const early = sparkAt(b, 3, 0.1);
    const late = sparkAt(b, 3, 2);
    expect(Math.abs(late.vx)).toBeLessThan(Math.abs(early.vx));
    expect(late.vy).toBeGreaterThan(early.vy);
  });

  it('fades sparks out over their life', () => {
    const b = planFireworks(options).bursts[0];
    expect(sparkLook(b, 0, b.life[0] * 0.99).alpha).toBeLessThan(0.01);
    expect(sparkLook(b, 0, b.life[0] + 0.1).alpha).toBe(0);
    expect(sparkLook(b, 0, 0).radius).toBeCloseTo(FIREWORKS.radius);
  });

  it('leads each burst with a streak from below that ends where it bursts', () => {
    const b = planFireworks(options).bursts[0];
    expect(streakAt(b, 0)).toEqual({ x: b.x0, y: b.base });
    expect(streakAt(b, 1)).toEqual({ x: b.x, y: b.y });
  });
});
