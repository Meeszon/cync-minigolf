import { FAKE_MENU as menu } from './fake-order-service';
import { placedLine } from './menu';
import { countOf, freeItemsOf, orderMoney, tabMoney, tipOf } from './money';
import type { OrderLine, PaymentCard, PlacedOrder, Tab } from './types';

const card: PaymentCard = { id: 'c', brand: 'visa', last4: '4242', expires: '08/28' };

const lines: OrderLine[] = [
  { item: 'fries', count: 2 },
  { item: 'whiteWine', count: 1 },
  { item: 'redWine', count: 2 },
];

describe('money', () => {
  it('gives the priciest drinks away, one per coupon, the first of equals, never a snack', () => {
    expect(freeItemsOf(menu, lines, 1)).toEqual(['whiteWine']);
    expect(freeItemsOf(menu, lines, 2)).toEqual(['whiteWine', 'redWine']);
    expect(freeItemsOf(menu, lines, 9)).toEqual(['whiteWine', 'redWine', 'redWine']);
    expect(freeItemsOf(menu, lines, 0)).toEqual([]);
    expect(freeItemsOf(menu, [{ item: 'miniPizza', count: 1 }], 1)).toEqual([]);
    const drinks = [
      { item: 'lemonade', count: 1 },
      { item: 'beer', count: 1 },
      { item: 'cola', count: 1 },
    ];
    expect(freeItemsOf(menu, drinks, 2)).toEqual(['beer', 'lemonade']);
  });

  it('spends no coupon on a drink that costs nothing', () => {
    const items = menu[0].items.map((item) => (item.id === 'water' ? { ...item, price: 0 } : item));
    const freeWater = [{ ...menu[0], items }];
    expect(freeItemsOf(freeWater, [{ item: 'water', count: 1 }], 1)).toEqual([]);
  });

  it('taxes what is left after the coupon, and takes off one drink', () => {
    expect(countOf(lines)).toBe(5);
    expect(orderMoney(menu, lines, ['whiteWine'], 8)).toEqual({
      subtotal: 3800,
      discount: 900,
      tax: 232,
      total: 3132,
    });
    expect(orderMoney(menu, [{ item: 'icedTea', count: 1 }], [], 9.5).tax).toBe(36);
    expect(orderMoney(menu, [{ item: 'cola', count: 1 }], ['cola'], 8).total).toBe(0);
    expect(orderMoney(menu, lines, ['whiteWine', 'redWine'], 8).discount).toBe(1800);
  });

  it('sums the tab and tips on it before tax, after the coupon', () => {
    const order = (freeItems: PlacedOrder['freeItems']): PlacedOrder => ({
      id: String(freeItems),
      at: 0,
      lines: lines.map((line) => placedLine(menu, line)),
      money: orderMoney(menu, lines, freeItems, 8),
      freeItems,
      table: null,
      hole: 1,
      delivered: true,
    });
    const tab: Tab = { card, orders: [order(['whiteWine']), order([])] };
    expect(tabMoney(tab)).toEqual({ subtotal: 7600, discount: 900, tax: 536, total: 7236 });
    expect(tipOf(tab, 18)).toBe(1206);
    expect(tipOf(tab, 0)).toBe(0);
  });
});
