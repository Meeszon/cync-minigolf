import { railCentred, railFade, railRestingAt } from './hole-rail-frame';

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

describe('railCentred', () => {
  it('is white at the centre, clear a slot away', () => {
    expect(railCentred(0, 76)).toBe(1);
    expect(railCentred(38, 76)).toBe(0.5);
    expect(railCentred(-100, 76)).toBe(0);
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
