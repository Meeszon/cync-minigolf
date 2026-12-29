import { MOST_OF_ONE, addTo, cartMoney, countIn, isAllFree, removeFrom } from './cart';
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

  it('stops at the most of one item', () => {
    const cart = [{ item: 'cola', count: MOST_OF_ONE }];
    expect(addTo(cart, 'cola')).toBe(cart);
  });

  it('calls an item free only while every one of it is', () => {
    const cart = [{ item: 'cola', count: 2 }];
    expect(isAllFree(cart, ['cola', 'cola'], 'cola')).toBe(true);
    expect(isAllFree(cart, ['cola'], 'cola')).toBe(false);
    expect(isAllFree(cart, [], 'water')).toBe(false);
  });

  it('gives the same money object until something changes', () => {
    const cart = [{ item: 'cola' as const, count: 2 }];
    const state = { menu, cart, coupons: [], taxPercent: () => 8 };
    const money = cartMoney(state);
    expect(money).toEqual({
      subtotal: 700,
      discount: 0,
      tax: 56,
      total: 756,
      freeItems: [],
      count: 2,
    });
    expect(cartMoney({ ...state, cart })).toBe(money);
    expect(cartMoney({ ...state, coupons: [{ id: 'c1', roundId: 'round-1' }] }).freeItems).toEqual([
      'cola',
    ]);
    expect(cartMoney({ ...state, taxPercent: () => 0 }).tax).toBe(0);
  });
});

describe('the cart total with the coupon', () => {
  const totalOf = (cart: OrderLine[], coupons: number) =>
    cartMoney({
      menu,
      cart,
      coupons: Array.from({ length: coupons }, (_, i) => ({ id: `c${i}`, roundId: 'round-1' })),
      taxPercent: () => 8,
    }).total;

  it('covers one of the drink and charges the rest', () => {
    expect(totalOf([{ item: 'cola', count: 1 }], 1)).toBe(0);
    expect(totalOf([{ item: 'cola', count: 2 }], 1)).toBe(378);
    expect(totalOf([{ item: 'cola', count: 2 }], 2)).toBe(0);
    const withFries = [
      { item: 'cola' as const, count: 1 },
      { item: 'fries' as const, count: 1 },
    ];
    expect(totalOf(withFries, 2)).toBe(totalOf([{ item: 'fries', count: 1 }], 0));
  });

  it('charges every drink without a coupon', () => {
    expect(totalOf([{ item: 'cola', count: 1 }], 0)).toBe(378);
  });
});
