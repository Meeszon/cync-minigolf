import { ticketView } from './coupon-view';

const words = (coupons: number, free: string[] = []) => {
  const { title, line, used } = ticketView(coupons, free);
  return [title, line, used];
};

describe('the coupon ticket', () => {
  it('counts the coupons held', () => {
    expect(words(1)).toEqual(['Free drink', 'Any drink, on the house', false]);
    expect(words(2)).toEqual(['2 free drinks', 'Any drinks, on the house', false]);
  });

  it('names the drinks it is used on, and what is left', () => {
    expect(words(1, ['Lemonade'])).toEqual(['Free drink', 'On your Lemonade', true]);
    expect(words(2, ['Lemonade'])).toEqual([
      '2 free drinks',
      'On your Lemonade · 1 more free drink',
      false,
    ]);
    expect(words(2, ['Lemonade', 'Coca-Cola'])).toEqual([
      '2 free drinks',
      'On your Lemonade and Coca-Cola',
      true,
    ]);
    expect(words(3, ['Beer', 'Beer', 'Water'])[1]).toBe('On your Beer and Water');
    expect(words(4, ['Beer', 'Wine', 'Water'])[1]).toBe(
      'On your Beer, Wine and Water · 1 more free drink',
    );
  });

  it('says the same to VoiceOver', () => {
    expect(ticketView(2, ['Lemonade']).label).toBe(
      '2 free drinks, on the house, used on your Lemonade, 1 more free drink',
    );
  });
});
