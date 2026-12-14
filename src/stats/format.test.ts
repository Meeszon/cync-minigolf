import { formatAverage, formatCount, formatVsPar } from './format';

describe('formatCount', () => {
  it.each([
    [0, '0'],
    [9, '9'],
    [1284, '1,284'],
    [9999, '9,999'],
    [10000, '10k'],
    [12345, '12.3k'],
    [12960, '13k'],
  ])('%d → %s', (n, text) => expect(formatCount(n)).toBe(text));
});

describe('formatVsPar', () => {
  it('uses a real minus, a plus, and 0 for even', () => {
    expect(formatVsPar(-2)).toBe('−2');
    expect(formatVsPar(0)).toBe('0');
    expect(formatVsPar(4)).toBe('+4');
  });
});

describe('formatAverage', () => {
  it('shows one decimal with a real minus', () => {
    expect(formatAverage(5.3)).toBe('+5.3');
    expect(formatAverage(-0.4)).toBe('−0.4');
    expect(formatAverage(2)).toBe('+2.0');
    expect(formatAverage(0)).toBe('0.0');
  });

  it('never shows a signed zero', () => {
    expect(formatAverage(-0.04)).toBe('0.0');
    expect(formatAverage(0.04)).toBe('0.0');
  });
});
