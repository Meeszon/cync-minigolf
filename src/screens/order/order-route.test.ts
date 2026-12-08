import { gameState, type Round, type RoundEvent } from '@/domain';

import { couponPrint, orderCentre } from './order-route';

const round: Round = {
  joinCode: '1234',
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

describe('orderCentre', () => {
  it("is Join's ring outside a round, and before going on to it", () => {
    expect(orderCentre({ round: null, game: null, enteredRound: false })).toEqual({ kind: 'join' });
    expect(orderCentre({ round, game: onHole2, enteredRound: false })).toEqual({ kind: 'join' });
  });

  it("is the round's hole ring, not yet a button's look before it starts", () => {
    expect(orderCentre({ round, game: onHole2, enteredRound: true })).toMatchObject({
      kind: 'round',
      hole: 2,
      holes: 2,
      started: true,
    });
    expect(orderCentre({ round, game: notStarted, enteredRound: true })).toMatchObject({
      kind: 'round',
      hole: 1,
      started: false,
    });
  });

  it('is the flag once the round is over', () => {
    expect(orderCentre({ round, game: ended, enteredRound: true }).kind).toBe('roundOver');
  });
});

describe('couponPrint', () => {
  it("is the print colour of the coupon's ball, or null", () => {
    expect(couponPrint(round, notStarted)).toBeNull();
    expect(couponPrint(null, null)).toBeNull();
    const ace = play([
      { type: 'ballAtTee', hole: 1, ball: 'B' },
      { type: 'stroke', hole: 1, ball: 'B' },
      { type: 'ballHoled', hole: 1, ball: 'B' },
    ]);
    expect(couponPrint(round, ace)).toMatch(/^#/);
  });
});
