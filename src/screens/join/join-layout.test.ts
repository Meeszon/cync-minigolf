import { joinFrame } from './join-layout';

describe('joinFrame', () => {
  it('keeps the code boxes clear of the nav on a 375 × 667 phone', () => {
    const se = { width: 375, height: 667, headerBottom: 71, navSpace: 96, codeBoxHeight: 76 };
    const frame = joinFrame({ ...se, errorGap: 12 });
    expect(frame.windowTop).toBeGreaterThanOrEqual(se.headerBottom + 16);
    expect(frame.boxesTop + se.codeBoxHeight).toBeLessThanOrEqual(se.height - se.navSpace - 12);
  });
});
