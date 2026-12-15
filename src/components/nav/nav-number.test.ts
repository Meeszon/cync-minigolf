import { numberNudge } from './nav-number';

const cync = {
  fontFamily: 'Unbounded_500Medium',
  fontSize: 22,
  lineHeight: 22,
  letterSpacing: -0.5,
};
const tapIns = { fontFamily: 'NewKansas-Medium', fontSize: 22, lineHeight: 22, letterSpacing: 0.7 };

describe('numberNudge', () => {
  it('makes up for the trailing tracking, then nudges Unbounded numbers onto their optical centre', () => {
    // −0.25 for the tracking iOS adds after the last digit, then the table's own nudge.
    expect(numberNudge(1, cync)).toEqual({ x: -0.5, y: 0 });
    expect(numberNudge(7, cync)).toEqual({ x: -0.5, y: 0.75 });
    expect(numberNudge(10, cync)).toEqual({ x: -1, y: 0.25 });
    expect(numberNudge(18, cync)).toEqual({ x: -1.75, y: 0.25 });
  });

  it('scales the nudges with the size', () => {
    expect(numberNudge(7, { ...cync, fontSize: 44, letterSpacing: 0 })).toEqual({
      x: -0.5,
      y: 1.5,
    });
  });

  it('centres Tap Ins’ numbers on their ink, without Unbounded’s nudges', () => {
    for (const n of [1, 7, 10, 18]) expect(numberNudge(n, tapIns)).toEqual({ x: 0.35, y: 0.1 });
  });
});
