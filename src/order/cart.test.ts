import { addTo, cartMoney, countIn, removeFrom } from './cart';
import { FAKE_MENU as menu } from './fake-order-service';
import type { OrderLine } from './types';

describe('the cart', () => {
  it('keeps the order things were added in and drops a line at 0', () => {
    let cart: readonly OrderLine[] = [];
    for (const item of ['fries', 'cola', 'fries'] as const) cart = addTo(cart, item);
    expect(cart).toEqual([
      { item: 'fries', count: 2 },
      { item: 'cola', count: 1 },
    ]);
    expect(countIn(cart, 'fries')).toBe(2);
    expect(countIn(cart, 'water')).toBe(0);
    cart = removeFrom(cart, 'cola');
    expect(cart).toEqual([{ item: 'fries', count: 2 }]);
    expect(removeFrom(cart, 'cola')).toBe(cart);
  });

  it('gives the same money object until something changes', () => {
    const cart = [{ item: 'cola' as const, count: 2 }];
    const state = { menu, cart, round: { hole: 1, coupon: false }, taxPercent: () => 8 };
    const money = cartMoney(state);
    expect(money).toEqual({
      subtotal: 700,
      discount: 0,
      tax: 56,
      total: 756,
      freeItem: null,
      count: 2,
    });
    expect(cartMoney({ ...state, round: { hole: 2, coupon: false } })).toBe(money);
    expect(cartMoney({ ...state, round: { hole: 2, coupon: true } }).freeItem).toBe('cola');
    expect(cartMoney({ ...state, taxPercent: () => 0 }).tax).toBe(0);
  });
});

describe('the cart total with the coupon', () => {
  const totalOf = (cart: OrderLine[], coupon: boolean) =>
    cartMoney({ menu, cart, round: { hole: 1, coupon }, taxPercent: () => 8 }).total;

  it('is free for just the covered drink', () => {
    expect(totalOf([{ item: 'cola', count: 1 }], true)).toBe(0);
  });

  it('covers one of two of that drink', () => {
    expect(totalOf([{ item: 'cola', count: 2 }], true)).toBe(378);
  });

  it('charges a paid item next to the covered drink', () => {
    expect(
      totalOf(
        [
          { item: 'cola', count: 1 },
          { item: 'fries', count: 1 },
        ],
        true,
      ),
    ).toBe(totalOf([{ item: 'fries', count: 1 }], false));
  });

  it('charges every drink outside a round, and once the coupon is used', () => {
    const cart = [{ item: 'cola' as const, count: 1 }];
    expect(cartMoney({ menu, cart, round: null, taxPercent: () => 8 }).total).toBe(378);
    expect(totalOf(cart, false)).toBe(378);
  });
});
