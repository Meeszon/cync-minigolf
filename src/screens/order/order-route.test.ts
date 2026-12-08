import { gameState, type Round, type RoundEvent } from '@/domain';

import { couponPrint, orderCentre, orderExit, orderFrom } from './order-route';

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

describe('orderFrom', () => {
  it('says where Order came from', () => {
    expect(orderFrom('round')).toEqual({ pathname: '/order', params: { from: 'round' } });
  });
});

describe('orderCentre', () => {
  it("is Join's ring outside a round, and before going on to it", () => {
    expect(orderCentre({ round: null, game: null, enteredRound: false })).toEqual({ kind: 'join' });
    expect(orderCentre({ round, game: onHole2, enteredRound: false })).toEqual({ kind: 'join' });
  });

  it("is the round's hole ring, not yet a button's look before it starts", () => {
    expect(orderCentre({ round, game: onHole2, enteredRound: true }, 'round')).toMatchObject({
      kind: 'round',
      hole: 2,
      holes: 2,
      started: true,
    });
    expect(orderCentre({ round, game: notStarted, enteredRound: true }, 'round')).toMatchObject({
      kind: 'round',
      hole: 1,
      started: false,
    });
  });

  it("keeps the round's ring over a round that ended meanwhile; the flag over Return balls", () => {
    expect(orderCentre({ round, game: ended, enteredRound: true }, 'round').kind).toBe('round');
    expect(orderCentre({ round, game: ended, enteredRound: true }, 'returnBalls').kind).toBe(
      'roundOver',
    );
    // Opened by a table's code over a finished round.
    expect(orderCentre({ round, game: ended, enteredRound: true }).kind).toBe('roundOver');
  });
});

describe('orderExit', () => {
  it('goes back to the screen under it', () => {
    const exit = (under: string) => orderExit({ under, status: 'joined', ballsReturned: false });
    expect(exit('round')).toBe('back');
    expect(exit('return-balls')).toBe('back');
    expect(orderExit({ under: 'index', status: 'idle', ballsReturned: false })).toBe('join');
  });

  it('leaves for Join when the desk closed the round while Order was open', () => {
    expect(orderExit({ under: 'return-balls', status: 'joined', ballsReturned: true })).toBe(
      'leave',
    );
  });

  it('goes to Join once the round is gone', () => {
    expect(orderExit({ under: 'round', status: 'idle', ballsReturned: false })).toBe('join');
    expect(orderExit({ under: 'round', status: 'wrongCode', ballsReturned: false })).toBe('join');
  });

  it('opened cold, leads to Join, or into a round that resumed meanwhile', () => {
    expect(orderExit({ under: undefined, status: 'resuming', ballsReturned: false })).toBe('join');
    expect(orderExit({ under: undefined, status: 'joined', ballsReturned: false })).toBe('enter');
    expect(orderExit({ under: 'index', status: 'joined', ballsReturned: false })).toBe('enter');
    expect(orderExit({ under: 'index', status: 'resuming', ballsReturned: false })).toBe('back');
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
