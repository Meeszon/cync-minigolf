import { FAKE_MENU as menu } from './fake-order-service';
import { countOf, freeItemOf, orderMoney, tabMoney, tipOf, usd } from './money';
import type { OrderLine, PaymentCard, PlacedOrder, Tab } from './types';

const card: PaymentCard = { id: 'c', brand: 'visa', last4: '4242', expires: '08/28' };

const lines: OrderLine[] = [
  { item: 'fries', count: 2 },
  { item: 'whiteWine', count: 1 },
  { item: 'redWine', count: 2 },
];

describe('money', () => {
  it('writes dollars', () => {
    expect([0, 5, 350, 123456].map(usd)).toEqual(['$0.00', '$0.05', '$3.50', '$1234.56']);
  });

  it('gives the priciest drink away, the first of equals, never a snack', () => {
    expect(freeItemOf(menu, lines, true)).toBe('whiteWine');
    expect(freeItemOf(menu, lines, false)).toBeNull();
    expect(freeItemOf(menu, [{ item: 'miniPizza', count: 1 }], true)).toBeNull();
  });

  it('taxes what is left after the coupon, and takes off one drink', () => {
    expect(countOf(lines)).toBe(5);
    expect(orderMoney(menu, lines, 'whiteWine', 8)).toEqual({
      subtotal: 3800,
      discount: 900,
      tax: 232,
      total: 3132,
    });
    expect(orderMoney(menu, [{ item: 'icedTea', count: 1 }], null, 9.5).tax).toBe(36);
    expect(orderMoney(menu, [{ item: 'cola', count: 1 }], 'cola', 8).total).toBe(0);
  });

  it('sums the tab and tips on it before tax, after the coupon', () => {
    const order = (freeItem: PlacedOrder['freeItem']): PlacedOrder => ({
      id: String(freeItem),
      at: 0,
      lines,
      money: orderMoney(menu, lines, freeItem, 8),
      freeItem,
      table: null,
      hole: 1,
      delivered: true,
    });
    const tab: Tab = { card, orders: [order('whiteWine'), order(null)] };
    expect(tabMoney(tab)).toEqual({ subtotal: 7600, discount: 900, tax: 536, total: 7236 });
    expect(tipOf(tab, 18)).toBe(1206);
    expect(tipOf(tab, 0)).toBe(0);
  });
});
