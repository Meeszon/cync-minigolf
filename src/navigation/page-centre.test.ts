import { gameState, type Round, type RoundEvent } from '@/domain';

import { pageCentre } from './page-centre';

const round: Round = {
  id: 'round-1',
  joinCode: '1234',
  venue: 'cync',
  dayPass: false,
  course: {
    holes: [
      { number: 1, par: 2 },
      { number: 2, par: 3 },
    ],
  },
  balls: [
    { id: 'A', colorName: 'Blue' },
    { id: 'B', colorName: 'Red' },
  ],
};

type Unnumbered = RoundEvent extends infer E
  ? E extends RoundEvent
    ? Omit<E, 'seq'>
    : never
  : never;

function play(events: Unnumbered[]) {
  return gameState(
    round,
    events.map((e, i) => ({ ...e, seq: i + 1 }) as RoundEvent),
    { strokeCap: 9 },
  );
}
const notStarted = play([]);
const onHole2 = play([
  { type: 'ballAtTee', hole: 1, ball: 'A' },
  { type: 'ballHoled', hole: 1, ball: 'A' },
  { type: 'ballAtTee', hole: 1, ball: 'B' },
  { type: 'ballHoled', hole: 1, ball: 'B' },
  { type: 'ballAtTee', hole: 2, ball: 'A' },
]);
const ended = play([
  { type: 'ballHoled', hole: 1, ball: 'A' },
  { type: 'ballHoled', hole: 1, ball: 'B' },
  { type: 'ballHoled', hole: 2, ball: 'A' },
  { type: 'ballHoled', hole: 2, ball: 'B' },
]);

describe('pageCentre', () => {
  it("is Join's cup outside a round, and before going on to it", () => {
    expect(pageCentre({ round: null, game: null, enteredRound: false })).toEqual({ kind: 'join' });
    expect(pageCentre({ round, game: onHole2, enteredRound: false })).toEqual({ kind: 'join' });
  });

  it("is the round's cup with its hole, not started before the first ball", () => {
    expect(pageCentre({ round, game: onHole2, enteredRound: true })).toMatchObject({
      kind: 'round',
      hole: 2,
      holes: 2,
      started: true,
    });
    expect(pageCentre({ round, game: notStarted, enteredRound: true })).toMatchObject({
      kind: 'round',
      hole: 1,
      started: false,
    });
  });

  it('is the flag once the round is over', () => {
    expect(pageCentre({ round, game: ended, enteredRound: true }).kind).toBe('roundOver');
  });
});
