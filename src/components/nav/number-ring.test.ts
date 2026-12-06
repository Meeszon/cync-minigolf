import { numberNudge } from './number-ring';

const cync = {
  fontFamily: 'Unbounded_500Medium',
  fontSize: 20,
  lineHeight: 20,
  letterSpacing: -0.5,
};
const tapIns = { fontFamily: 'NewKansas-Medium', fontSize: 20, lineHeight: 20, letterSpacing: 0.7 };

describe('numberNudge', () => {
  it('puts Unbounded numbers where the walkthrough measured them (its NB_OPTICAL)', () => {
    // The browser kept the tracking after the last digit too, so the net nudge is the table's.
    expect(numberNudge(1, cync)).toEqual({ x: -0.25, y: 0 });
    expect(numberNudge(7, cync)).toEqual({ x: -0.25, y: 1.5 });
    expect(numberNudge(10, cync)).toEqual({ x: -0.75, y: 0.25 });
    expect(numberNudge(18, cync)).toEqual({ x: -1.25, y: 0.25 });
  });

  it('centres Tap Ins’ numbers on their ink, without Unbounded’s nudges', () => {
    for (const n of [1, 7, 10, 18]) expect(numberNudge(n, tapIns)).toEqual({ x: 0.35, y: 0.09 });
  });
});
