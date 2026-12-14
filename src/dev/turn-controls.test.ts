import { gameState, type RoundEvent } from '@/domain';
import type { SensorEvent } from '@/round/simulator';
import { simulatedRound } from '@/round/simulator/autoplay';

import { roundCourses } from '@/venue/course';
import { venues } from '@/venue/venues';

import { courseTee, liveStrokes, turnControls } from './turn-controls';

const rules = { strokeCap: 9 };
const round = simulatedRound(1, 3);
const [a, b, c] = round.balls.map((ball) => ball.id);
const on = { simulated: true, ended: false, strokeCap: 9 };

function game(events: SensorEvent[]) {
  return gameState(
    round,
    events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent),
    rules,
  );
}

describe('turnControls', () => {
  it('offers only a ball on tee 1 before the round', () => {
    const turn = turnControls(game([]), round, on);
    expect(turn.canTee).toBe(true);
    expect(turn.events.tee).toEqual([{ type: 'ballAtTee', hole: 1, ball: a }]);
    expect(turn.canSense).toBe(false);
    expect(turn.canHoleInOne).toBe(false);
    expect(turn.canToLastTurn).toBe(true);
  });

  it('puts the second ball on tee 1 instead, before the round', () => {
    const turn = turnControls(game([]), round, on);
    expect(turn.events.teeOther).toEqual([{ type: 'ballAtTee', hole: 1, ball: b }]);
  });

  it('offers Tee for the ball the app waits for, or another ball in its place', () => {
    const waiting = game([
      { type: 'ballAtTee', hole: 1, ball: a },
      { type: 'ballHoled', hole: 1, ball: a },
    ]);
    expect(waiting).toMatchObject({ activeBall: b, activeOnTee: false });
    const turn = turnControls(waiting, round, on);
    expect(turn.canTee).toBe(true);
    expect(turn.events.tee).toEqual([{ type: 'ballAtTee', hole: 1, ball: b }]);
    expect(turn.events.teeOther).toEqual([{ type: 'ballAtTee', hole: 1, ball: c }]);
    // A stroke without a tee still plays the waiting ball.
    expect(turn.canSense).toBe(true);
  });

  it('offers only an early tee for the next ball once the up ball is on the tee', () => {
    const turn = turnControls(game([{ type: 'ballAtTee', hole: 1, ball: a }]), round, on);
    expect(turn.canTee).toBe(false);
    expect(turn.events.tee).toEqual([]);
    expect(turn.events.teeOther).toEqual([{ type: 'ballAtTee', hole: 1, ball: b }]);
  });

  it('offers a hole in one, and two in a row, on a live ball with no strokes', () => {
    const turn = turnControls(game([{ type: 'ballAtTee', hole: 1, ball: a }]), round, on);
    expect(turn.ball).toBe(a);
    expect(turn.canHoleInOne).toBe(true);
    expect(turn.nextUp).toBe(b);
    expect(turn.events.twoHolesInOne).toEqual([
      { type: 'ballHoled', hole: 1, ball: a },
      { type: 'ballHoled', hole: 1, ball: b },
    ]);
    // Both count as holes in one, in that order.
    const after = game([{ type: 'ballAtTee', hole: 1, ball: a }, ...turn.events.twoHolesInOne]);
    expect(after.holesInOne).toEqual([
      { ball: a, hole: 1 },
      { ball: b, hole: 1 },
    ]);
  });

  it('has no hole in one after a stroke, and strokes up to the cap', () => {
    const g = game([
      { type: 'ballAtTee', hole: 1, ball: a },
      { type: 'stroke', hole: 1, ball: a },
      { type: 'stroke', hole: 1, ball: a },
    ]);
    const turn = turnControls(g, round, on);
    expect(liveStrokes(g)).toBe(2);
    expect(turn.canSense).toBe(true);
    expect(turn.canHoleInOne).toBe(false);
    expect(turn.events.twoHolesInOne).toEqual([]);
    expect(turn.events.toCap).toHaveLength(7);
  });

  it('has no second hole in one for the last ball of a hole', () => {
    const g = game([
      { type: 'ballAtTee', hole: 1, ball: a },
      { type: 'ballHoled', hole: 1, ball: a },
      { type: 'stroke', hole: 1, ball: b },
      { type: 'ballHoled', hole: 1, ball: b },
    ]);
    const turn = turnControls(g, round, on);
    expect(turn.ball).toBe(c);
    expect(turn.canHoleInOne).toBe(true);
    // Up next is the first ball on hole 2, which has not played hole 1 again.
    expect(turn.nextUp).toBeNull();
  });

  it('finds the live ball’s last earlier hole, for a fix', () => {
    const turn = turnControls(
      game([
        { type: 'ballAtTee', hole: 1, ball: a },
        { type: 'stroke', hole: 1, ball: a },
        { type: 'ballHoled', hole: 1, ball: a },
        { type: 'ballHoled', hole: 1, ball: b },
        { type: 'ballHoled', hole: 1, ball: c },
      ]),
      round,
      on,
    );
    expect(turn.ball).toBe(a);
    expect(turn.hole).toBe(2);
    expect(turn.previous).toEqual({ hole: 1, strokes: 1 });
  });

  it('offers nothing without a simulated round, or once it has ended', () => {
    const g = game([{ type: 'ballAtTee', hole: 1, ball: a }]);
    for (const options of [
      { ...on, simulated: false },
      { ...on, ended: true },
    ]) {
      const turn = turnControls(g, round, options);
      expect(turn.canSense).toBe(false);
      expect(turn.canHoleInOne).toBe(false);
      expect(turn.canToLastTurn).toBe(false);
      expect(turn.events.holed).toEqual([]);
      expect(turn.canTeeOther).toBe(false);
    }
    expect(turnControls(null, null, on).canTee).toBe(false);
  });
});

describe('courseTee', () => {
  const courses = roundCourses(venues.par);
  const par = { ...round, course: courses[0], courses };
  const cardOf = (events: SensorEvent[], course: string) =>
    gameState(
      par,
      events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent),
      rules,
      course,
    );

  it('puts the first ball on tee 1 of a course not started', () => {
    expect(courseTee(cardOf([], 'slate'), par, 'slate')).toEqual([
      { type: 'ballAtTee', hole: 1, ball: a, course: 'slate' },
    ]);
  });

  it('puts the up ball of that course’s card on its tee', () => {
    const played: SensorEvent[] = [
      { type: 'ballAtTee', hole: 1, ball: a, course: 'slate' },
      { type: 'ballHoled', hole: 1, ball: a, course: 'slate' },
    ];
    expect(courseTee(cardOf(played, 'slate'), par, 'slate')).toEqual([
      { type: 'ballAtTee', hole: 1, ball: b, course: 'slate' },
    ]);
    expect(courseTee(cardOf(played, 'fern'), par, 'fern')).toEqual([
      { type: 'ballAtTee', hole: 1, ball: a, course: 'fern' },
    ]);
  });
});
