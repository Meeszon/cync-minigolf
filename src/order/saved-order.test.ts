import { FAKE_MENU } from './fake-order-service';
import { placedLine } from './menu';
import { readOrder, writeOrder } from './saved-order';
import type { PaymentCard, Tab } from './types';

const LAST_EVENING = new Date(2020, 7, 31, 23, 50).getTime();
const AFTER_MIDNIGHT = new Date(2020, 8, 1, 0, 10).getTime();
const card: PaymentCard = { id: 'c', brand: 'visa', last4: '4242', expires: '08/20' };
const tab: Tab = {
  card,
  orders: [
    {
      id: 'o1',
      at: LAST_EVENING,
      lines: [placedLine(FAKE_MENU, { item: 'cola', count: 1 })],
      money: { subtotal: 350, discount: 0, tax: 28, total: 378 },
      freeItems: [],
      table: 12,
      hole: null,
      delivered: false,
    },
  ],
};

it('keeps the open tab and its cards when the card has expired since', () => {
  const saved = writeOrder(
    {
      cart: [],
      cards: [card],
      cardId: 'c',
      tab,
      table: null,
      tableMark: null,
      coupons: [],
      helpSeen: false,
    },
    LAST_EVENING,
  );
  expect(readOrder(saved, AFTER_MIDNIGHT, FAKE_MENU)).toMatchObject({ tab, cards: [card] });
});
