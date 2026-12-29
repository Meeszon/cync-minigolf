import { FAKE_MENU as menu } from '@/order/fake-order-service';
import { placedLine } from '@/order/menu';
import type { PlacedOrder, Tab } from '@/order/types';

import { pillView, statusView, whereLabel, whereLine } from './order-view';

const card = { id: 'c', brand: 'visa', last4: '4242', expires: '08/28' } as const;
const order = (over: Partial<PlacedOrder> = {}): PlacedOrder => ({
  id: 'o1',
  at: 0,
  lines: [
    placedLine(menu, { item: 'cola', count: 2 }),
    placedLine(menu, { item: 'fries', count: 1 }),
  ],
  money: { subtotal: 1250, discount: 0, tax: 100, total: 1350 },
  freeItems: [],
  table: null,
  hole: 3,
  delivered: false,
  ...over,
});
const tab = (...orders: PlacedOrder[]): Tab => ({ card, orders });
const inRound = { table: null, round: { hole: 3 } };

describe('where it is brought', () => {
  it('says the hole in a round, the table once set, the scan without either', () => {
    expect(whereLine(inRound)).toBe('Brought straight to whichever hole you’re on.');
    expect(whereLine({ ...inRound, table: 12 })).toBe('Brought to table 12.');
    expect(whereLine({ table: null, round: null })).toBe('Scan the code on your table to order.');
    expect(whereLabel({ table: null, round: null })).toBe('Where we bring it: not set yet. Change');
    expect(whereLabel({ ...inRound, table: 4 })).toBe('Where we bring it: table 4. Change');
  });
});

describe('statusView', () => {
  it('is the title and where-line before any order', () => {
    const view = statusView({ ...inRound, tab: null, paid: null });
    expect(view).toMatchObject({ key: 'menu', title: 'Drinks & snacks', tile: null });
    expect(view.line).toBe('Brought straight to whichever hole you’re on.');
  });

  it('shows an order being prepared with its first picture and count', () => {
    const view = statusView({ ...inRound, tab: tab(order()), paid: null });
    expect(view.title).toBe('Order’s in.');
    expect(view.shimmer + view.line).toBe('Being prepared, we’ll bring it out.');
    expect(view.tile).toEqual({
      opens: 'receipt',
      label: 'Receipt, 3 items, $13.50',
      picture: { key: 'cola', count: 3 },
    });
  });

  it('names the table it is prepared for', () => {
    const view = statusView({ ...inRound, tab: tab(order({ table: 12 })), paid: null });
    expect(view.line).toBe('\u00a0for table 12.');
  });

  it('is a new status for each order', () => {
    const one = statusView({ ...inRound, tab: tab(order()), paid: null });
    const two = statusView({
      ...inRound,
      tab: tab(order(), order({ id: 'o2' })),
      paid: null,
    });
    expect(one.key).not.toBe(two.key);
  });

  it('shows the open tab once delivered, its tile opening the tab', () => {
    const open = tab(order({ delivered: true }), order({ id: 'o2', delivered: true }));
    const view = statusView({ ...inRound, tab: open, paid: null });
    expect(view).toMatchObject({ title: 'Tab’s open.', line: '$27.00 so far. Pay at the end.' });
    expect(view.tile).toEqual({ opens: 'tab', label: 'Your tab, $27.00 so far', picture: null });
  });

  it('thanks for a closed tab until the next order', () => {
    const view = statusView({ ...inRound, tab: null, paid: 3186 });
    expect(view).toMatchObject({
      title: 'Tab closed.',
      line: 'Thank you! Paid $31.86.',
      tile: null,
    });
  });
});

describe('a tab that costs nothing', () => {
  const money = { subtotal: 400, discount: 400, tax: 0, total: 0 };

  it('has nothing to pay, open or closed', () => {
    const open = statusView({
      ...inRound,
      tab: tab(order({ delivered: true, money })),
      paid: null,
    });
    expect(open.line).toBe('Nothing to pay so far.');
    expect(open.tile?.label).toBe('Your tab, nothing to pay so far');
    expect(statusView({ ...inRound, tab: null, paid: 0 }).line).toBe('Thank you! Nothing to pay.');
  });
});

describe('pillView', () => {
  it('views the order, or adds to an open tab', () => {
    expect(pillView({ count: 1, subtotal: 350, discount: 0 }, false)).toEqual({
      action: 'View order',
      amount: '$3.50',
      label: 'View order, 1 item, $3.50',
    });
    expect(pillView({ count: 3, subtotal: 1250, discount: 0 }, true).label).toBe(
      'Add to tab, 3 items, $12.50',
    );
  });

  it('takes the coupon off but leaves the tax for Your order', () => {
    expect(pillView({ count: 2, subtotal: 700, discount: 350 }, true).amount).toBe('$3.50');
  });

  it('says Free for nothing to pay', () => {
    expect(pillView({ count: 1, subtotal: 350, discount: 350 }, true)).toMatchObject({
      amount: 'Free',
      label: 'Add to tab, 1 item, Free',
    });
  });
});
