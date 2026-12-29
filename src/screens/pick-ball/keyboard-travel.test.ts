import { heroOnTheWay, KEYBOARD_DOWN, liftOnTheWay, underLift } from './keyboard-travel';
import { HERO_ROOM, nameSpot, PICK_LAYOUT } from './seat-layout';

describe('heroOnTheWay', () => {
  it('keeps its size while the words leave it room, as on the 13 mini', () => {
    expect(heroOnTheWay(0, HERO_ROOM)).toEqual({ up: 0, scale: 1 });
    expect(heroOnTheWay(81, HERO_ROOM)).toEqual({ up: 58, scale: 1 });
  });

  it.each([108, 120, 148])('shrinks to stay between the header and the title (%i up)', (lift) => {
    const { up, scale } = heroOnTheWay(lift, HERO_ROOM);
    const centre = PICK_LAYOUT.heroY - up;
    const radius = (PICK_LAYOUT.heroSize * scale) / 2;
    expect(centre - radius).toBeCloseTo(8);
    expect(PICK_LAYOUT.nameTop - lift - (centre + radius)).toBeCloseTo(8);
  });
});

describe('underLift', () => {
  it('puts the ball where its seat shows while the ball’s layer is lifted and shrunk', () => {
    const centre = nameSpot(375, 71);
    const seat = { x: 56, y: 240, size: 40 };
    const lift = heroOnTheWay(148, HERO_ROOM);
    const from = underLift(seat, centre, lift);
    expect(centre.x + (from.x - centre.x) * lift.scale).toBeCloseTo(seat.x);
    expect(centre.y + (from.y - centre.y) * lift.scale - lift.up).toBeCloseTo(seat.y);
    expect(from.size * lift.scale).toBeCloseTo(seat.size);
  });
});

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
