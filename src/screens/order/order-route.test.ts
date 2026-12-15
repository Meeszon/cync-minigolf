import { gameState, type Round, type RoundEvent } from '@/domain';

import { couponPrint } from './order-route';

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
