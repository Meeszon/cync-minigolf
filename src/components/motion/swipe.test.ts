import { rubberBand, swipeTo } from './swipe';

const rules = { distance: 0.3, flick: 500, flickFrom: 16 };
const both = { width: 400, left: true, right: true };

describe('letting go of a page', () => {
  it.each([
    ['far to the right', 130, 0, 'left'],
    ['far to the left', -130, 0, 'right'],
    ['a flick to the right', 30, 900, 'left'],
    ['a flick to the left', -30, -900, 'right'],
    ['too short and slow', 80, 200, null],
    ['a twitch', 5, 900, null],
    ['far, then flicked back', 200, -900, null],
    ['not moved', 0, 900, null],
  ])('%s', (_, x, velocity, side) => {
    expect(swipeTo({ ...both, x, velocity }, rules)).toBe(side);
  });

  it('stays where there is no page on that side', () => {
    expect(swipeTo({ ...both, left: false, x: 300, velocity: 900 }, rules)).toBeNull();
    expect(swipeTo({ ...both, right: false, x: -300, velocity: -900 }, rules)).toBeNull();
  });
});

it('gives way less and less, never past its most', () => {
  expect(rubberBand(0, 56)).toBe(0);
  expect(rubberBand(50, 56)).toBeGreaterThan(rubberBand(20, 56));
  expect(rubberBand(-4000, 56)).toBeGreaterThan(-56);
  expect(rubberBand(-20, 56)).toBe(-rubberBand(20, 56));
});
