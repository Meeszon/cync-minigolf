import { gameState, type RoundEvent } from '@/domain';

import { autoplayScript, simulatedRound } from './autoplay';
import { courseFor, simulatedCourse } from './course';

const rules = { strokeCap: 9 };

/** Plays the script's sensor events (and the final roundEnded) through `gameState`. */
function playOut(seed: number, ballCount: number, { withEnd = true } = {}) {
  const round = simulatedRound(seed, ballCount);
  const { steps, plays } = autoplayScript({ seed, round, strokeCap: rules.strokeCap });
  const events: RoundEvent[] = [];
  for (const step of steps) {
    if (step.kind === 'event') events.push({ ...step.event, seq: events.length + 1 });
    if (step.kind === 'ballsReturned' && withEnd) {
      events.push({ type: 'roundEnded', seq: events.length + 1 });
    }
  }
  return { round, steps, plays, events, state: gameState(round, events, rules) };
}

const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

describe('simulatedRound', () => {
  it('has the made-up course, the asked number of balls and a 4-digit join code', () => {
    const round = simulatedRound(7, 5);
    expect(round.course).toBe(simulatedCourse);
    expect(round.balls).toHaveLength(5);
    expect(new Set(round.balls.map((b) => b.id)).size).toBe(5);
    expect(round.joinCode).toMatch(/^\d{4}$/);
  });

  it('is the same for the same seed', () => {
    expect(simulatedRound(42, 4)).toEqual(simulatedRound(42, 4));
    expect(simulatedRound(42, 4).joinCode).not.toBe(simulatedRound(43, 4).joinCode);
  });

  it('has the 9-hole course when asked', () => {
    expect(simulatedRound(7, 5, 9).course).toBe(courseFor(9));
    expect(simulatedRound(7, 5, 18).course).toBe(simulatedCourse);
  });

  it('keeps 2 to 6 balls', () => {
    expect(simulatedRound(1, 1).balls).toHaveLength(2);
    expect(simulatedRound(1, 9).balls).toHaveLength(6);
  });
});

describe('the course', () => {
  it('has 18 holes with pars from 2 to 4', () => {
    expect(simulatedCourse.holes.map((h) => h.number)).toEqual(
      Array.from({ length: 18 }, (_, i) => i + 1),
    );
    for (const hole of simulatedCourse.holes) {
      expect(hole.par).toBeGreaterThanOrEqual(2);
      expect(hole.par).toBeLessThanOrEqual(4);
    }
  });
});

describe('the 9-hole course', () => {
  it('has 9 holes with pars from 2 to 4, a front nine of par 24 to 30', () => {
    const { holes } = courseFor(9);
    expect(holes.map((h) => h.number)).toEqual(Array.from({ length: 9 }, (_, i) => i + 1));
    for (const hole of holes) {
      expect(hole.par).toBeGreaterThanOrEqual(2);
      expect(hole.par).toBeLessThanOrEqual(4);
    }
    const par = holes.reduce((sum, h) => sum + h.par, 0);
    expect(par).toBeGreaterThanOrEqual(24);
    expect(par).toBeLessThanOrEqual(30);
  });

  it('is played to the end, every hole by every ball', () => {
    for (const seed of seeds.slice(0, 20)) {
      const round = simulatedRound(seed, 4, 9);
      const { steps, plays } = autoplayScript({ seed, round, strokeCap: rules.strokeCap });
      expect(plays).toHaveLength(9 * round.balls.length);
      expect(steps.at(-1)?.kind).toBe('ballsReturned');
      const events: RoundEvent[] = [];
      for (const step of steps) {
        if (step.kind === 'event') events.push({ ...step.event, seq: events.length + 1 });
      }
      const state = gameState(round, events, rules);
      expect(state.status).toBe('ended');
      for (const score of state.scores) expect(score.holesPlayed).toBe(9);
    }
  });
});

describe('autoplayScript', () => {
  it('is deterministic from the seed', () => {
    const round = simulatedRound(5, 4);
    expect(autoplayScript({ seed: 5, round, strokeCap: 9 })).toEqual(
      autoplayScript({ seed: 5, round, strokeCap: 9 }),
    );
    expect(autoplayScript({ seed: 5, round, strokeCap: 9 }).steps).not.toEqual(
      autoplayScript({ seed: 6, round, strokeCap: 9 }).steps,
    );
  });

  it('starts with other phones joining, before any sensor event, and leaves a seat open', () => {
    for (const seed of seeds) {
      const { steps, round } = playOut(seed, 4);
      const firstEvent = steps.findIndex((s) => s.kind === 'event');
      const joins = steps.filter((s) => s.kind === 'phoneJoins');
      expect(steps.slice(0, firstEvent).every((s) => s.kind === 'phoneJoins')).toBe(true);
      expect(joins.length).toBeLessThan(round.balls.length);
    }
  });

  it('starts the round with the first ball at the first tee', () => {
    const { steps, round } = playOut(3, 4);
    const events = steps.flatMap((s) => (s.kind === 'event' ? [s.event] : []));
    expect(events[0]).toEqual({ type: 'ballAtTee', hole: 1, ball: round.balls[0].id });
  });

  it('ends with the balls returned', () => {
    const { steps } = playOut(3, 4);
    expect(steps.at(-1)?.kind).toBe('ballsReturned');
  });

  it('waits a believable time between steps', () => {
    for (const seed of seeds) {
      const { steps } = playOut(seed, 4);
      for (const step of steps) {
        expect(step.delay).toBeGreaterThanOrEqual(500);
        expect(step.delay).toBeLessThanOrEqual(120_000);
      }
      // A group of four plays 18 holes in roughly half an hour to an hour and a half at 1×.
      const total = steps.reduce((sum, s) => sum + s.delay, 0);
      expect(total).toBeGreaterThan(20 * 60_000);
      expect(total).toBeLessThan(90 * 60_000);
    }
  });

  it('sometimes plays a hole in one, a capped hole and a sensor miss', () => {
    const plays = seeds.flatMap((seed) => playOut(seed, 4).plays);
    const share = (test: (p: (typeof plays)[number]) => boolean) =>
      plays.filter(test).length / plays.length;
    expect(share((p) => p.strokes === 1 && p.outcome === 'holed')).toBeGreaterThan(0.005);
    expect(share((p) => p.strokes === 1 && p.outcome === 'holed')).toBeLessThan(0.15);
    expect(share((p) => p.outcome === 'capped')).toBeGreaterThan(0.002);
    expect(share((p) => p.outcome === 'capped')).toBeLessThan(0.05);
    expect(share((p) => p.missed.length > 0)).toBeGreaterThan(0.01);
    expect(share((p) => p.missed.length > 0)).toBeLessThan(0.15);
    for (const kind of ['stroke', 'holed', 'tee'] as const) {
      expect(plays.some((p) => p.missed.includes(kind))).toBe(true);
    }
  });

  it('plays every hole for every ball', () => {
    const { plays, round } = playOut(9, 3);
    expect(plays).toHaveLength(18 * round.balls.length);
  });
});

describe('a whole autoplayed round through gameState', () => {
  it.each([2, 3, 4, 5, 6])('ends with sane scores for %i balls', (ballCount) => {
    for (const seed of seeds) {
      const { state, round } = playOut(seed, ballCount);
      expect(state.status).toBe('ended');
      expect(state.scores).toHaveLength(round.balls.length);
      for (const score of state.scores) {
        expect(score.holesPlayed).toBe(18);
        for (const hole of score.holes) {
          expect(hole.strokes).toBeGreaterThanOrEqual(1);
          expect(hole.strokes).toBeLessThanOrEqual(9);
          expect(hole.finish).not.toBeNull();
        }
        expect(score.total).toBeGreaterThanOrEqual(18);
        expect(score.vsPar).toBeGreaterThan(-25);
        expect(score.vsPar).toBeLessThan(60);
      }
      expect(state.ranking[0].rank).toBe(1);
    }
  });

  it('has ended on the sensors alone, before the balls are returned', () => {
    for (const seed of seeds) {
      expect(playOut(seed, 4, { withEnd: false }).state.status).toBe('ended');
    }
  });

  it('counts the planned strokes, less the strokes the sensor missed', () => {
    const { state, plays } = playOut(11, 4);
    for (const play of plays) {
      const hole = state.scores
        .find((s) => s.ball === play.ball)!
        .holes.find((h) => h.hole === play.hole)!;
      const missedStrokes = play.missed.filter((m) => m === 'stroke').length;
      expect(hole.strokes).toBe(Math.max(1, play.strokes - missedStrokes));
    }
  });

  it('puts every ball on the tee at its turn, unless the tee sensor misses it', () => {
    for (const seed of seeds.slice(0, 20)) {
      const { events, plays } = playOut(seed, 4);
      for (const play of plays) {
        const tees = events.filter(
          (e) => e.type === 'ballAtTee' && e.hole === play.hole && e.ball === play.ball,
        );
        expect(tees).toHaveLength(play.missed.includes('tee') ? 0 : 1);
      }
    }
  });

  it('waits for each next ball, and now and then another ball or an early one is put down', () => {
    let tees = 0;
    let waited = 0;
    let other = 0;
    let early = 0;
    for (const seed of seeds.slice(0, 20)) {
      const { round, events } = playOut(seed, 4, { withEnd: false });
      events.forEach((event, i) => {
        if (event.type !== 'ballAtTee') return;
        const before = gameState(round, events.slice(0, i), rules);
        // A cup the sensor missed can hold the group back a hole; that is not a turn.
        if (before.status !== 'playing' || before.currentHole !== event.hole) return;
        tees++;
        if (!before.activeOnTee) waited++;
        if (!before.activeOnTee && before.activeBall !== event.ball) other++;
        if (before.activeOnTee && before.activeBall !== event.ball) early++;
        // A ball put down early never takes the turn from the ball in play.
        const after = gameState(round, events.slice(0, i + 1), rules);
        if (before.activeOnTee) expect(after.activeBall).toBe(before.activeBall);
        else expect(after).toMatchObject({ activeBall: event.ball, activeOnTee: true });
      });
    }
    expect(waited / tees).toBeGreaterThan(0.75);
    expect(other / tees).toBeGreaterThan(0.05);
    expect(other / tees).toBeLessThan(0.25);
    expect(early / tees).toBeGreaterThan(0.03);
    expect(early / tees).toBeLessThan(0.2);
  });

  it('has a hole in one in some rounds', () => {
    const withOne = seeds.filter((seed) => playOut(seed, 4).state.coupon !== null);
    expect(withOne.length).toBeGreaterThan(5);
    expect(withOne.length).toBeLessThan(seeds.length);
  });
});
