import { ticketView } from './coupon-view';

describe('ticketView', () => {
  it('offers any drink, then names the one it paid for', () => {
    expect(ticketView(null)).toMatchObject({
      title: 'Free drink',
      line: 'Any drink, on the house',
    });
    expect(ticketView('Lemonade')).toEqual({
      title: 'Free drink',
      line: 'On your Lemonade',
      label: 'Free drink, on the house, used on your Lemonade',
    });
  });
});
