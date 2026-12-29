import { cardAt, fingerAt, stepSwipedTo } from './step-swipe';

describe('letting go of a step', () => {
  it.each([
    ['a slow drag far enough left goes on', -90, 0, 1, 2],
    ['a slow drag far enough right goes back', 90, 0, 1, 0],
    ['a short slow drag stays', -40, -100, 1, 1],
    ['a short flick goes on', -20, -600, 1, 2],
    ['a flick back towards the middle stays', -120, 600, 1, 1],
    ['the podium has nothing before it', 200, 900, 0, 0],
    ['the leaderboard has nothing after it', -200, -900, 2, 2],
  ] as const)('%s', (_, finger, velocity, from, to) => {
    expect(stepSwipedTo(finger, velocity, from)).toBe(to);
  });
});

it('gives less past the ends, and is picked up there without a jump', () => {
  expect(cardAt(-100, 0)).toBe(-100);
  expect(cardAt(100, 0)).toBeLessThan(50);
  expect(fingerAt(cardAt(100, 0), 0)).toBeCloseTo(100);
  expect(fingerAt(cardAt(-100, 2), 2)).toBeCloseTo(-100);
});
