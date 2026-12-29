import { cartMoney } from '@/order/cart';
import { FAKE_MENU as menu } from '@/order/fake-order-service';
import { placedLine } from '@/order/menu';
import type { ClosedTab, OrderLine, PlacedOrder, Tab } from '@/order/types';

import { pillView } from './order-view';
import { placeTile, placeView } from './place-view';
import { receiptView } from './receipt-view';
import { refusedCopy } from './refused-view';
import { allLines, closedView, closingView, tabGroups, tipOptions } from './tab-view';
import { cardTile, yourOrderView } from './your-order-view';

const card = { id: 'c', brand: 'visa', last4: '4242', expires: '08/28' } as const;
const at = (h: number, m: number) => new Date(2026, 11, 8, h, m).getTime();

const first: PlacedOrder = {
  id: 'o1',
  at: at(19, 54),
  lines: [
    placedLine(menu, { item: 'cola', count: 2 }),
    placedLine(menu, { item: 'lemonade', count: 1 }),
  ],
  money: { subtotal: 1100, discount: 400, tax: 56, total: 756 },
  freeItems: ['lemonade'],
  table: 12,
  hole: 3,
  delivered: true,
};
const second: PlacedOrder = {
  id: 'o2',
  at: at(8, 5),
  lines: [
    placedLine(menu, { item: 'beer', count: 2 }),
    placedLine(menu, { item: 'cola', count: 1 }),
  ],
  money: { subtotal: 1650, discount: 0, tax: 132, total: 1782 },
  freeItems: [],
  table: null,
  hole: 5,
  delivered: false,
};
const tab: Tab = { card, orders: [first, second] };

describe('receiptView', () => {
  it('lists the order, the coupon and the money', () => {
    const view = receiptView(first, at(22, 0));
    expect(view.when).toBe('Today, 7:54 PM · Table 12');
    expect(view.lines.map((l) => [l.count, l.name, l.price])).toEqual([
      ['2×', 'Coca-Cola', '$7.00'],
      ['1×', 'Lemonade', '$4.00'],
      ['', 'Coupon · Free drink', '−$4.00'],
    ]);
    expect(view.sums).toEqual([
      { label: 'Subtotal', amount: '$11.00' },
      { label: 'Sales tax', amount: '$0.56' },
    ]);
    expect(view.total).toBe('$7.56');
  });

  it('counts the free drinks on the coupon line', () => {
    const two = {
      ...first,
      money: { ...first.money, discount: 750 },
      freeItems: ['lemonade', 'cola'],
    };
    expect(receiptView(two).lines.at(-1)).toMatchObject({
      name: 'Coupons · 2 free drinks',
      price: '−$7.50',
    });
  });

  it('has no table or coupon line without them', () => {
    const view = receiptView(second, at(22, 0));
    expect(view.when).toBe('Today, 8:05 AM');
    expect(view.lines).toHaveLength(2);
  });
});

describe('the tab', () => {
  it('shows each order with its time and whether it came', () => {
    expect(tabGroups(tab).map((g) => [g.time, g.delivered, g.lines.length])).toEqual([
      ['7:54 PM · Table 12', true, 3],
      ['8:05 AM', false, 2],
    ]);
  });

  it('takes the free drink off on the order it paid for', () => {
    expect(tabGroups(tab)[0].lines.at(-1)).toMatchObject({
      name: 'Coupon · Free drink',
      price: '−$4.00',
    });
    expect(tabGroups(tab)[1].lines.some((line) => line.key === 'coupon')).toBe(false);
  });

  it('tips on what was bought, less the coupon', () => {
    expect(tipOptions(tab)).toEqual([
      { percent: 0, label: 'No tip', amount: '$0' },
      { percent: 15, label: '15%', amount: '$3.53' },
      { percent: 18, label: '18%', amount: '$4.23' },
      { percent: 20, label: '20%', amount: '$4.70' },
    ]);
    expect(closingView(tab, 18)).toEqual({
      sums: [
        { label: 'Tab so far', amount: '$25.38' },
        { label: 'Tip (18%)', amount: '$4.23' },
      ],
      total: 2961,
      button: 'Pay $29.61',
    });
    expect(closingView(tab, 0).sums[1]).toEqual({ label: 'Tip', amount: '$0.00' });
  });

  it('closes rather than pays a tab that costs nothing', () => {
    const money = { subtotal: 400, discount: 400, tax: 0, total: 0 };
    expect(closingView({ card, orders: [{ ...first, money }] }, 18).button).toBe('Close tab');
  });

  it('adds up the same item across orders, apart once its price changed', () => {
    expect(allLines(tab).map((line) => [line.name, line.count])).toEqual([
      ['Coca-Cola', 3],
      ['Lemonade', 1],
      ['Beer', 2],
    ]);
    const [cola] = first.lines;
    const dearer = { ...second, lines: [{ ...cola, price: 400 }] };
    expect(allLines({ card, orders: [first, dearer] }).map((l) => [l.price, l.count])).toEqual([
      [350, 2],
      [400, 1],
      [400, 2],
    ]);
  });

  it('says what was paid once closed', () => {
    const closed: ClosedTab = { tab, tipPercent: 18, tip: 423, total: 2961 };
    const view = closedView(closed);
    expect(view.orders).toBe('2 orders');
    expect(view.sums.map((s) => s.label)).toEqual(['Subtotal', 'Coupon', 'Sales tax', 'Tip (18%)']);
    expect(view.sums[1].amount).toBe('−$4.00');
    expect(view.paid).toBe('$29.61');
  });
});

describe('placeView', () => {
  it('offers the hole or a table in a round', () => {
    expect(placeView(true, null)).toMatchObject({ title: 'Bring it to', close: 'Cancel' });
    expect(placeView(true, 12).rows[1]).toMatchObject({
      title: 'Table 12',
      line: 'Scan again to change table',
    });
  });

  it('has only the table outside a round', () => {
    expect(placeView(false, null).rows).toEqual([
      { place: 'table', title: 'At a table', line: 'Scan the code on your table' },
    ]);
    expect(placeView(false, 12)).toMatchObject({
      title: 'Your table',
      close: 'Done',
      rows: [{ title: 'Table 12', line: 'We bring it to this table', info: true }],
    });
  });
});

describe('cardTile', () => {
  it('shows the card alone and says the tab after this order', () => {
    expect(cardTile(card, '$48.88')).toMatchObject({
      label: 'On your tab',
      value: '•••• 4242',
      said: 'On your tab, Visa •••• 4242, $48.88 with this order',
    });
  });
});

describe('placeTile', () => {
  it('says where the order goes, and to a screen reader that it can change', () => {
    expect(placeTile({ table: null, round: { hole: 3 } })).toMatchObject({
      value: 'The course',
      said: 'Bring it to: The course. Change',
    });
    expect(placeTile({ table: 12, round: { hole: 3 } }).value).toBe('Table 12');
    expect(placeTile({ table: 12, round: null }).value).toBe('Table 12');
  });

  it('names no place while there is none', () => {
    expect(placeTile({ table: null, round: null }).value).toBe('Not set yet');
  });
});

describe('refusedCopy', () => {
  it('is about the order, the payment or the card', () => {
    expect(refusedCopy('declined', 'order').line).toBe('Nothing was held. Try another card.');
    expect(refusedCopy('declined', 'payment').line).toBe('Nothing was paid. Try another card.');
    expect(refusedCopy('declined', 'card').line).toBe('Check the details or try another card.');
    expect(refusedCopy('couponUsed', 'payment')).toEqual(refusedCopy('couponUsed', 'order'));
  });
});

describe('yourOrderView', () => {
  const money = {
    subtotal: 1100,
    discount: 400,
    tax: 56,
    total: 756,
    freeItems: ['lemonade'],
  };
  const cart = first.lines;

  it('marks the free drink and opens a tab', () => {
    const view = yourOrderView(menu, { cart, tab: null, table: null, round: { hole: 3 } }, money);
    expect(view.lines[1]).toMatchObject({ name: 'Lemonade', price: 'Free', was: '$4.00' });
    expect(view.sums.map((s) => s.label)).toEqual(['Subtotal', 'Coupon', 'Sales tax']);
    expect(view.button).toBe('Open tab · $7.56');
    expect(view.tabAfter).toBeNull();
  });

  it('adds to an open tab, and says Free for nothing to pay', () => {
    const free = { ...money, subtotal: 400, tax: 0, total: 0 };
    const view = yourOrderView(menu, { cart, tab, table: 12, round: null }, free);
    expect(view.button).toBe('Add to tab · Free');
    expect(view.total).toBe('Free');
    expect(view.tabAfter).toBe('$25.38');
  });

  it('asks for a table with nowhere to bring it', () => {
    const view = yourOrderView(menu, { cart, tab: null, table: null, round: null }, money);
    expect(view.button).toBe('Scan your table');
  });
});

describe('a free drink in Your order', () => {
  const placed = { tab: null, table: null, round: { hole: 3 } };
  const money = (count: number) => ({
    subtotal: 400 * count,
    discount: 400,
    tax: 0,
    total: 400 * (count - 1),
    freeItems: ['lemonade'],
  });

  it('is free, with its price struck', () => {
    const [line] = yourOrderView(
      menu,
      { ...placed, cart: [{ item: 'lemonade', count: 1 }] },
      money(1),
    ).lines;
    expect([line.price, line.was]).toEqual(['Free', '$4.00']);
  });

  it('takes off as many as the coupons cover, and counts them in the sums', () => {
    const view = yourOrderView(
      menu,
      { ...placed, cart: [{ item: 'lemonade', count: 3 }] },
      { ...money(3), discount: 800, freeItems: ['lemonade', 'lemonade'] },
    );
    expect([view.lines[0].price, view.lines[0].was]).toEqual(['$4.00', '$12.00']);
    expect(view.sums[1]).toEqual({ label: 'Coupons', amount: '−$8.00' });
  });

  it('counts the others in the line', () => {
    const [line] = yourOrderView(
      menu,
      { ...placed, cart: [{ item: 'lemonade', count: 2 }] },
      money(2),
    ).lines;
    expect([line.price, line.was]).toEqual(['$4.00', '$8.00']);
    expect(line.label).toBe('2 Lemonade, $4.00, was $8.00');
  });
});

describe('the coupon on the pill and Your order', () => {
  const shown = (cart: OrderLine[], coupon: boolean) => {
    const placed = {
      cart,
      tab,
      table: null,
      round: { hole: 3 },
      coupons: coupon ? [{ id: 'c1', roundId: 'round-1' }] : [],
    };
    const money = cartMoney({ ...placed, menu, taxPercent: () => 8 });
    const order = yourOrderView(menu, placed, money);
    return { pill: pillView(money, true).amount, button: order.button, total: order.total };
  };

  it('takes the free drink off everywhere; the pill leaves out the tax', () => {
    expect(shown([{ item: 'cola', count: 1 }], true)).toEqual({
      pill: 'Free',
      button: 'Add to tab · Free',
      total: 'Free',
    });
    expect(shown([{ item: 'cola', count: 2 }], true)).toEqual({
      pill: '$3.50',
      button: 'Add to tab · $3.78',
      total: '$3.78',
    });
    expect(shown([{ item: 'cola', count: 1 }], false).button).toBe('Add to tab · $3.78');
  });
});
