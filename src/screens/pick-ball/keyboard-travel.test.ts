import { KEYBOARD_DOWN, liftOnTheWay } from './keyboard-travel';

describe('liftOnTheWay', () => {
  const opening = { fromHeight: 0, toHeight: 336, fromLift: 0 };

  it('sets off and arrives with the keyboard', () => {
    expect(liftOnTheWay(KEYBOARD_DOWN, 0, 0)).toBe(0);
    expect(liftOnTheWay(opening, 0, 45)).toBe(0);
    expect(liftOnTheWay(opening, 168, 45)).toBe(22.5);
    expect(liftOnTheWay(opening, 336, 45)).toBe(45);
  });

  it('never goes past the resting lift when the keyboard overshoots', () => {
    expect(liftOnTheWay(opening, 340, 45)).toBe(45);
  });

  it('carries on from the same lift when the keyboard turns back or grows halfway', () => {
    const closing = { fromHeight: 168, toHeight: 0, fromLift: 22.5 };
    expect(liftOnTheWay(closing, 168, 0)).toBe(22.5);
    expect(liftOnTheWay(closing, 0, 0)).toBe(0);
    const growing = { fromHeight: 291, toHeight: 336, fromLift: 0 };
    expect(liftOnTheWay(growing, 291, 45)).toBe(0);
    expect(liftOnTheWay(growing, 336, 45)).toBe(45);
  });
});
