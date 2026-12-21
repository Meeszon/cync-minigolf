import { courseInPlay, startingOn } from './courses';
import { gameState } from './game-state';
import type { BallId, Course, GameRules, Round, RoundEvent } from './types';

const fern: Course = {
  id: 'fern',
  holes: [
    { number: 1, par: 2 },
    { number: 2, par: 3 },
  ],
};
const slate: Course = {
  id: 'slate',
  holes: [
    { number: 1, par: 3 },
    { number: 2, par: 4 },
  ],
};
const round: Round = {
  id: 'round-1',
  joinCode: '1234',
  venue: 'cync',
  dayPass: false,
  course: fern,
  courses: [fern, slate],
  balls: [
    { id: 'A', colorName: 'Red' },
    { id: 'B', colorName: 'Blue' },
  ],
};
const rules: GameRules = { strokeCap: 9 };

type On = 'fern' | 'slate';
type Unsequenced = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

const tee = (course: On, hole: number, ball: BallId): Unsequenced => ({
  type: 'ballAtTee',
  hole,
  ball,
  course,
});
const play = (course: On, hole: number, ball: BallId, strokes: number): Unsequenced[] => [
  tee(course, hole, ball),
  ...Array.from({ length: strokes }, () => ({ type: 'stroke', hole, ball, course }) as const),
  { type: 'ballHoled', hole, ball, course },
];
const sequence = (events: Unsequenced[]): RoundEvent[] =>
  events.map((event, i) => ({ ...event, seq: i + 1 }) as RoundEvent);
const totals = (events: RoundEvent[], start: Round = round) =>
  gameState(start, events, rules).scores.map((s) => [s.ball, s.total, s.vsPar]);

describe('several courses', () => {
  it('plays the pick until a ball lands on a tee, then the tee’s course', () => {
    const onSlate = startingOn(round, 'slate');
    expect(onSlate.course).toBe(slate);
    expect(startingOn(round, 'gone')).toBe(round);
    expect(courseInPlay(onSlate, [])).toBe(slate);
    expect(courseInPlay(onSlate, sequence([tee('fern', 1, 'A')]))).toBe(fern);
  });

  it('scores against the par of the course in play', () => {
    const events = sequence([...play('slate', 1, 'A', 2), ...play('slate', 1, 'B', 3)]);
    expect(totals(events)).toEqual([
      ['A', 2, -1],
      ['B', 3, 0],
    ]);
  });

  it('keeps a card per course: a switch mid-round starts the other’s, and coming back resumes', () => {
    const fernHole1 = [...play('fern', 1, 'A', 2), ...play('fern', 1, 'B', 1)];
    const toSlate = sequence([...fernHole1, tee('slate', 1, 'A')]);
    const onSlate = gameState(round, toSlate, rules);
    expect(courseInPlay(round, toSlate)).toBe(slate);
    expect(onSlate.currentHole).toBe(1);
    expect(onSlate.scores.map((s) => s.total)).toEqual([0, 0]);

    const back = sequence([...fernHole1, tee('slate', 1, 'A'), tee('fern', 2, 'A')]);
    const onFern = gameState(round, back, rules);
    expect(courseInPlay(round, back)).toBe(fern);
    expect(onFern.currentHole).toBe(2);
    expect(onFern.scores.map((s) => s.total)).toEqual([2, 1]);
  });

  it('puts a sensor event on its own course’s card, and a fix on the card in play', () => {
    const events = sequence([
      tee('fern', 1, 'A'),
      tee('slate', 1, 'B'),
      { type: 'stroke', hole: 1, ball: 'A', course: 'fern' },
      { type: 'scoreFixed', hole: 1, ball: 'B', strokes: 2 },
    ]);
    const slateCard = gameState(round, events, rules);
    expect(slateCard.scores.map((s) => s.holes[0].strokes)).toEqual([0, 2]);
    const fernCard = gameState(round, events, rules, 'fern');
    expect(fernCard.scores.map((s) => s.holes[0].strokes)).toEqual([1, 0]);
  });

  it('keeps a coupon earned on the other course', () => {
    const events = sequence([...play('fern', 1, 'B', 0), tee('slate', 1, 'A')]);
    const game = gameState(round, events, rules);
    expect(game.holesInOne).toEqual([]);
    expect(game.coupons).toMatchObject([{ ball: 'B', hole: 1, redeemed: false }]);
  });

  it('no longer moves once the round has ended', () => {
    const events = sequence([tee('fern', 1, 'A'), { type: 'roundEnded' }, tee('slate', 1, 'A')]);
    expect(courseInPlay(round, events)).toBe(fern);
  });

  it('leaves a one-course round as it was', () => {
    const single: Round = { ...round, course: { holes: fern.holes }, courses: undefined };
    const events = sequence(play('slate', 1, 'A', 2));
    expect(courseInPlay(single, events)).toBe(single.course);
    expect(gameState(single, events, rules).scores[0].vsPar).toBe(0);
  });
});
