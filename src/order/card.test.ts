import {
  brandOf,
  cardFrom,
  formatCardNumber,
  formatExpiry,
  isCompleteCard,
  isExpiryToCome,
  isOnlyExpiryWrong,
} from './card';

const entry = { number: '5555 4444 3333 1111', expires: '09/98', cvc: '123', zip: '10001' };

describe('cards', () => {
  it('writes the number in fours, at most 16 digits', () => {
    expect(formatCardNumber('')).toBe('');
    expect(formatCardNumber('42424')).toBe('4242 4');
    expect(formatCardNumber('4242-4242 4242x42429')).toBe('4242 4242 4242 4242');
  });

  it.each([
    ['', ''],
    ['1', '1'],
    ['8', '08'],
    ['0', '0'],
    ['08', '08'],
    ['082', '08/2'],
    ['08/289', '08/28'],
    ['1/28', '01/28'],
    ['12/28', '12/28'],
    ['08/2028', '08/28'],
  ])('writes the expiry %j as %j', (typed, shown) => {
    expect(formatExpiry(typed)).toBe(shown);
  });

  it('knows a Mastercard by its first digit', () => {
    expect(['2', '5', '4', ''].map(brandOf)).toEqual(['mastercard', 'mastercard', 'visa', 'visa']);
  });

  it('is complete only with every field right', () => {
    expect(isCompleteCard(entry)).toBe(true);
    for (const wrong of [
      { number: '4242' },
      { expires: '13/29' },
      { cvc: '12' },
      { zip: '1000' },
    ]) {
      expect(isCompleteCard({ ...entry, ...wrong })).toBe(false);
    }
  });

  it('takes a card up to the end of its month', () => {
    const inMarch = new Date(2027, 2, 31, 23).getTime();
    expect(isExpiryToCome('03/27', inMarch)).toBe(true);
    expect(isExpiryToCome('02/27', inMarch)).toBe(false);
    expect(isExpiryToCome('12/26', inMarch)).toBe(false);
    expect(isExpiryToCome('01/28', inMarch)).toBe(true);
  });

  it('tells a wrong expiry from an empty field', () => {
    expect(isOnlyExpiryWrong({ ...entry, expires: '13/30' })).toBe(true);
    expect(isOnlyExpiryWrong({ ...entry, expires: '01/20' })).toBe(true);
    expect(isOnlyExpiryWrong({ ...entry, expires: '13/30', zip: '' })).toBe(false);
    expect(isOnlyExpiryWrong({ ...entry, expires: '09/' })).toBe(false);
    expect(isOnlyExpiryWrong(entry)).toBe(false);
  });

  it('keeps only the brand, last four and expiry', () => {
    expect(cardFrom(entry, 'a')).toEqual({
      id: 'a',
      brand: 'mastercard',
      last4: '1111',
      expires: '09/98',
    });
    expect(cardFrom({ ...entry, cvc: '' }, 'a')).toBeNull();
  });
});
