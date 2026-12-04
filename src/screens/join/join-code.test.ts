import { joinCodeFromQr } from './join-code';

describe('joinCodeFromQr', () => {
  it('reads a bare code', () => {
    expect(joinCodeFromQr('4821')).toBe('4821');
  });

  it('reads the code from a link', () => {
    expect(joinCodeFromQr('https://cync.golf/join?code=4821')).toBe('4821');
    expect(joinCodeFromQr('https://cync.golf/r/2026/4821')).toBe('4821');
  });

  it('takes the last 4-digit run, and ignores longer numbers', () => {
    expect(joinCodeFromQr('receipt 123456 code 0042')).toBe('0042');
  });

  it('is null without a 4-digit code', () => {
    expect(joinCodeFromQr('hello')).toBeNull();
    expect(joinCodeFromQr('12345')).toBeNull();
    expect(joinCodeFromQr('')).toBeNull();
  });
});
