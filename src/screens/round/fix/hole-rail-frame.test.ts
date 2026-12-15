import { railFade, railNearest, railRestingAt } from './hole-rail-frame';

const rail = { fadeOver: 230, shrink: 0.3, fade: 0.55 };

describe('railFade', () => {
  it('is whole at the centre and shrinks and fades to its floor 230 away', () => {
    expect(railFade(0, rail, false)).toEqual({ scale: 1, opacity: 1 });
    expect(railFade(-115, rail, false)).toEqual({ scale: 0.85, opacity: 0.725 });
    expect(railFade(230, rail, false).scale).toBeCloseTo(0.7);
    expect(railFade(230, rail, false).opacity).toBeCloseTo(0.45);
    expect(railFade(900, rail, false).opacity).toBeCloseTo(0.45);
  });

  it('under Reduce Motion only fades', () => {
    expect(railFade(230, rail, true).scale).toBe(1);
    expect(railFade(230, rail, true).opacity).toBeCloseTo(0.45);
  });
});

describe('railNearest', () => {
  it('names the card nearest the centre, held to the cards that can be reached', () => {
    expect(railNearest(0, 76, 4, 0, 4)).toBe(0);
    expect(railNearest(152, 76, 4, 0, 4)).toBe(2);
    expect(railNearest(-60, 76, 4, 0, 4)).toBe(0);
    expect(railNearest(600, 76, 4, 3, 4)).toBe(3);
  });

  it('keeps the card it had until the centre is past half way by the slack', () => {
    expect(railNearest(40, 76, 4, 0, 4)).toBe(0);
    expect(railNearest(42.5, 76, 4, 0, 4)).toBe(1);
    expect(railNearest(36, 76, 4, 1, 4)).toBe(1);
    expect(railNearest(33.5, 76, 4, 1, 4)).toBe(0);
  });

  it('starts over when the card it had can no longer be reached', () => {
    expect(railNearest(76, 76, 2, 5, 4)).toBe(1);
  });
});

describe('railRestingAt', () => {
  it('names the card on a snap point, held to the cards that can be reached', () => {
    expect(railRestingAt(152, 76, 4)).toBe(2);
    expect(railRestingAt(152.3, 76, 4)).toBe(2);
    expect(railRestingAt(-20, 76, 4)).toBe(-1);
    expect(railRestingAt(0, 76, 4)).toBe(0);
    expect(railRestingAt(304, 76, 4)).toBe(3);
    expect(railRestingAt(380, 76, 4)).toBe(3);
  });

  it('is -1 between cards', () => {
    expect(railRestingAt(100, 76, 4)).toBe(-1);
  });
});
