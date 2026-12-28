import {
  formatClockTime,
  formatCount,
  formatMoney,
  formatMoneyOff,
  formatNumber,
  formatPercent,
  formatSigned,
  formatSignedDecimal,
} from '.';

describe('money', () => {
  it('writes the venue currency with cents', () => {
    expect([0, 5, 350, 123456].map((c) => formatMoney(c))).toEqual([
      '$0.00',
      '$0.05',
      '$3.50',
      '$1,234.56',
    ]);
    expect(formatMoney(0, { whole: true })).toBe('$0');
  });

  it('takes off with a real minus', () => {
    expect(formatMoneyOff(450)).toBe('−$4.50');
  });
});

describe('numbers', () => {
  it('groups whole numbers', () => {
    expect([0, 9, 1284, 1283.6].map(formatNumber)).toEqual(['0', '9', '1,284', '1,284']);
  });

  it('writes whole percentages', () => {
    expect([1, 29, 57, 100].map(formatPercent)).toEqual(['1%', '29%', '57%', '100%']);
  });

  it.each([
    [9999, '9,999'],
    [10000, '10k'],
    [12345, '12.3k'],
    [12960, '13k'],
  ])('counts %d as %s', (n, text) => expect(formatCount(n)).toBe(text));

  it('signs with a real minus, and words zero as asked', () => {
    expect([-2, 0, 4].map((n) => formatSigned(n))).toEqual(['−2', '0', '+4']);
    expect(formatSigned(0, 'E')).toBe('E');
  });

  it('signs one decimal, never a signed zero', () => {
    expect([5.3, -0.4, 2, 0, -0.04, 0.04].map(formatSignedDecimal)).toEqual([
      '+5.3',
      '−0.4',
      '+2.0',
      '0.0',
      '0.0',
      '0.0',
    ]);
  });
});

describe('formatClockTime', () => {
  const at = (h: number, m: number) => new Date(2026, 11, 8, h, m).getTime();

  it('is 12-hour', () => {
    expect([at(0, 7), at(12, 0), at(19, 54)].map(formatClockTime)).toEqual([
      '12:07 AM',
      '12:00 PM',
      '7:54 PM',
    ]);
  });
});
