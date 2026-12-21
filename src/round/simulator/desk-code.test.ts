import { deskCodeFrom, isDeskCode, venueOfCode } from './desk-code';

describe('isDeskCode', () => {
  it('takes the configured desk code and any code whose last digit checks the first three', () => {
    expect(isDeskCode('1234', '1234')).toBe(true);
    expect(isDeskCode('4824', '1234')).toBe(true);
    expect(isDeskCode(deskCodeFrom('299'), '1234')).toBe(true);
  });

  it('turns away a code that fails the check or names no venue', () => {
    const codes = ['4825', '9999', '12a3', '48246', '5005', '0000', '5678'];
    expect(codes.map((code) => isDeskCode(code, '5678'))).toEqual(codes.map(() => false));
  });
});

describe('venueOfCode', () => {
  it('reads the venue from the first digit and only there', () => {
    const firstDigits = '0123456789'.split('').map((d) => venueOfCode(deskCodeFrom(`${d}00`)));
    expect(firstDigits).toEqual([
      null,
      'cync',
      'par',
      'tapins',
      'sandvalley',
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});
