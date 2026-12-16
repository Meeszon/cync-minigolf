import { grow, screenSize, spread } from './screen-size';

describe('screenSize', () => {
  it('leaves the mini as it is', () => {
    expect(screenSize({ width: 375, height: 812 }, { top: 50, bottom: 34 })).toEqual({
      width: 375,
      height: 812,
      insets: { top: 50, bottom: 34 },
      roomY: 0,
      scale: 1,
    });
  });

  it('gives a screen with no safe area its floor', () => {
    const size = screenSize({ width: 412, height: 923 }, { top: 0, bottom: 0 });
    expect(size.insets).toEqual({ top: 17, bottom: 16 });
    expect(size.roomY).toBe(923 - 33 - 728);
    expect(size.scale).toBeCloseTo(412 / 375);
  });

  it('never scales under the mini', () => {
    expect(screenSize({ width: 320, height: 568 }, { top: 20, bottom: 0 }).scale).toBe(1);
  });
});

describe('grow', () => {
  it('grows by a share of the scale, up to its cap', () => {
    expect(grow(100, 1)).toBe(100);
    expect(grow(100, 1.1)).toBeCloseTo(105);
    expect(grow(100, 2)).toBeCloseTo(110);
  });
});

describe('spread', () => {
  it('shares the room by weight, and adds nothing when there is none', () => {
    expect(spread(90, { top: 1, middle: 2 })).toEqual({ top: 30, middle: 60 });
    expect(spread(-20, { top: 1, middle: 2 })).toEqual({ top: 0, middle: 0 });
  });
});
