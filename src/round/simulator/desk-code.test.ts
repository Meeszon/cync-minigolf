import { deskCodeFrom, isDeskCode } from './desk-code';

describe('isDeskCode', () => {
  it('takes the configured desk code and any code whose last digit checks the first three', () => {
    expect(isDeskCode('1234', '1234')).toBe(true);
    expect(isDeskCode('4824', '1234')).toBe(true);
    expect(isDeskCode(deskCodeFrom('999'), '1234')).toBe(true);
  });

  it('turns away a code that fails the check', () => {
    expect(['4825', '9999', '12a3', '48246'].map((code) => isDeskCode(code, '1234'))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});
