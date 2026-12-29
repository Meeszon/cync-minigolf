import type { PlacedOrder } from '@/order/types';

import { receiptView } from './receipt-view';

const order: PlacedOrder = {
  id: 'o1',
  at: new Date(2026, 11, 8, 23, 50).getTime(),
  lines: [{ item: 'water', count: 2, name: 'Water', price: 0, picture: 'water' }],
  money: { subtotal: 0, discount: 0, tax: 0, total: 0 },
  freeItems: [],
  table: 12,
  hole: null,
  delivered: false,
};

describe('receiptView', () => {
  it('says Today only on the day itself', () => {
    const at = (day: number, hour: number, minute: number) =>
      receiptView(order, new Date(2026, 11, day, hour, minute).getTime()).when;
    expect(at(8, 23, 55)).toBe('Today, 11:50 PM · Table 12');
    expect(at(9, 0, 30)).toBe('Dec 8, 11:50 PM · Table 12');
  });

  it('says Free for a line that costs nothing', () => {
    expect(receiptView(order).lines[0].price).toBe('Free');
  });
});
