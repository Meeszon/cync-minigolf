import {
  SLOT_ANGLE,
  dialPoint,
  landingStart,
  planTurn,
  rollPerDegree,
  slotAngle,
  spotFor,
  yawAt,
  type DialSpot,
} from './dial-layout';

const mod = (a: number) => ((a % 360) + 360) % 360;

/** Plays turns in order (each ball live in turn) and returns the moves of each. */
function playTurns(balls: string[], turns: number, start = new Map<string, DialSpot>()) {
  const spots = new Map(start);
  const all = [];
  let previous: string | null = null;
  for (let t = 0; t < turns; t++) {
    const live = balls[t % balls.length];
    const next = balls[(t + 1) % balls.length];
    const moves = planTurn(spots, { balls, live, next, previous });
    for (const m of moves) spots.set(m.ball, m.park ?? m.to);
    all.push(moves);
    previous = live;
  }
  return { all, spots };
}

describe('the dial', () => {
  it('puts a ball in its slot at or below where it is, so it only rolls one way', () => {
    expect(slotAngle(54, 'live')).toBe(0);
    expect(slotAngle(0, 'previous')).toBe(-54);
    expect(slotAngle(-54, 'under')).toBe(-180);
    expect(slotAngle(-180, 'next')).toBe(-306);
    expect(slotAngle(-306, 'live')).toBe(-360);
    // Already there: it stays.
    expect(slotAngle(-180, 'under')).toBe(-180);
    expect(slotAngle(-360, 'live')).toBe(-360);
  });

  it('rolls every ball one place round per turn, never backwards, for 2 to 6 players', () => {
    for (let n = 2; n <= 6; n++) {
      const balls = Array.from({ length: n }, (_, i) => `b${i}`);
      const start = new Map(balls.map((b) => [b, spotFor('under')]));
      const { all } = playTurns(balls, 4 * n, start);
      for (const moves of all) {
        for (const m of moves) {
          expect(m.to.angle).toBeLessThanOrEqual(m.from.angle);
          // Never more than one lap.
          expect(m.from.angle - m.to.angle).toBeLessThan(360);
          if (m.park) expect(m.park.angle).toBeLessThanOrEqual(m.to.angle);
        }
      }
    }
  });

  it('brings next up in from the right and sends the live ball off to the left, 54 degrees each', () => {
    const balls = ['a', 'b', 'c', 'd'];
    const { all } = playTurns(balls, 8, new Map(balls.map((b) => [b, spotFor('under')])));
    // From the second turn on, the dial is in its steady state.
    for (let t = 2; t < all.length; t++) {
      const live = balls[t % 4];
      const before = balls[(t - 1) % 4];
      const comingIn = all[t].find((m) => m.ball === live)!;
      const goingOff = all[t].find((m) => m.ball === before)!;
      expect(comingIn.from.angle - comingIn.to.angle).toBe(54);
      expect(mod(comingIn.to.angle)).toBe(0);
      expect(goingOff.from.angle - goingOff.to.angle).toBe(54);
      expect(mod(goingOff.to.angle)).toBe(mod(SLOT_ANGLE.previous));
    }
  });

  it('reads upright in the live spot, and turns continuously while a ball is on screen', () => {
    const per = rollPerDegree(380, 72);
    const balls = ['a', 'b', 'c'];
    const { all } = playTurns(balls, 9, new Map(balls.map((b) => [b, spotFor('under')])));
    for (let t = 1; t < all.length; t++) {
      const live = all[t].find((m) => m.ball === balls[t % 3])!;
      expect(yawAt(live.to, per)).toBeCloseTo(0);
      // Rolling in (54 → 0) and off (0 → −54), the live spot does not move: no jump in its turn.
      expect(live.from.rest).toBe(live.to.rest);
      const off = all[t].find((m) => m.ball === balls[(t - 1) % 3])!;
      expect(off.from.rest).toBe(off.to.rest);
    }
  });

  it('parks the ball that just played at next up when it is also next (two players)', () => {
    const balls = ['a', 'b'];
    const { all } = playTurns(balls, 4, new Map(balls.map((b) => [b, spotFor('under')])));
    const moves = all[2];
    const off = moves.find((m) => m.ball === 'b')!;
    expect(mod(off.to.angle)).toBe(mod(SLOT_ANGLE.previous));
    expect(off.park).not.toBeNull();
    expect(mod(off.park!.angle)).toBe(SLOT_ANGLE.next);
    // From the parked spot it rolls in 54 degrees, like any other next ball.
    const back = all[3].find((m) => m.ball === 'b')!;
    expect(back.from.angle - back.to.angle).toBe(54);
  });

  it('rolls a ball taken out of turn in from wherever it waits', () => {
    const balls = ['a', 'b', 'c', 'd'];
    const spots = new Map<string, DialSpot>([
      ['a', spotFor('live')],
      ['b', spotFor('next')],
      ['c', spotFor('under')],
      ['d', spotFor('previous')],
    ]);
    // C strokes while B was next: C comes in, A rolls off, B is next again.
    const moves = planTurn(spots, { balls, live: 'c', next: 'b', previous: 'a' });
    const c = moves.find((m) => m.ball === 'c')!;
    expect(mod(c.to.angle)).toBe(0);
    expect(c.to.angle).toBeLessThan(c.from.angle);
    const b = moves.find((m) => m.ball === 'b')!;
    expect(b.to).toEqual(b.from);
  });

  it('lands the first ball from the next-up spot when the round starts', () => {
    const balls = ['a', 'b', 'c'];
    const spots = new Map(balls.map((b) => [b, spotFor('under')]));
    const moves = planTurn(spots, { balls, live: 'a', next: 'b', previous: null });
    const a = moves.find((m) => m.ball === 'a')!;
    const start = landingStart(a);
    expect(start.angle - a.to.angle).toBe(54);
    expect(start.rest).toBe(a.to.rest);
  });

  it('places a ball on the circle, clockwise from twelve o’clock', () => {
    const top = dialPoint(195, 626, 380, 0);
    expect(top.x).toBeCloseTo(195);
    expect(top.y).toBeCloseTo(246);
    const right = dialPoint(195, 626, 380, 90);
    expect(right.x).toBeCloseTo(575);
    expect(right.y).toBeCloseTo(626);
  });
});
