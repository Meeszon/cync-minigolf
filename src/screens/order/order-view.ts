import { itemOf } from '@/order/menu';
import { countOf, tabMoney, usd } from '@/order/money';
import type { Cents, MenuItemId, OrderState } from '@/order/types';

type Where = Pick<OrderState, 'table' | 'round'>;

export function whereLine({ table, round }: Where): string {
  if (table !== null) return `Brought to table ${table}.`;
  return round
    ? 'Brought straight to whichever hole you’re on.'
    : 'Scan the code on your table to order.';
}

export function whereLabel({ table, round }: Where): string {
  const where = table !== null ? `table ${table}` : round ? 'where you’re playing' : 'not set yet';
  return `Where we bring it: ${where}. Change`;
}

const items = (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`;

/** An order's total as it is shown everywhere: "Free" for nothing to pay. */
export const totalText = (cents: Cents): string => (cents === 0 ? 'Free' : usd(cents));

export interface StatusTile {
  opens: 'receipt' | 'tab';
  label: string;
  /** null: a receipt in place of the picture. */
  picture: { item: MenuItemId; count: number } | null;
}

export interface StatusView {
  /** A new key is a new status, which arrives. */
  key: string;
  title: string;
  /** The start of the line, with the light over it. */
  shimmer: string | null;
  line: string;
  tile: StatusTile | null;
}

export function statusView(state: Where & Pick<OrderState, 'tab' | 'paid'>): StatusView {
  const { tab, paid } = state;
  if (!tab) {
    const still = { shimmer: null, tile: null };
    return paid === null
      ? { key: 'menu', title: 'Drinks & snacks', line: whereLine(state), ...still }
      : { key: 'closed', title: 'Tab closed.', line: `Thanks! Paid ${usd(paid)}.`, ...still };
  }
  const latest = tab.orders[tab.orders.length - 1];
  if (latest.delivered) {
    const soFar = usd(tabMoney(tab).total);
    return {
      key: 'open',
      title: 'Tab’s open.',
      shimmer: null,
      line: `${soFar} so far. Pay at the end.`,
      tile: { opens: 'tab', label: `Your tab, ${soFar} so far`, picture: null },
    };
  }
  const count = countOf(latest.lines);
  return {
    key: `preparing ${latest.id}`,
    title: 'Order’s in.',
    shimmer: 'Being prepared',
    line: latest.table === null ? ', we’ll bring it out.' : ` for table ${latest.table}.`,
    tile: {
      opens: 'receipt',
      label: `Receipt, ${items(count)}, ${usd(latest.money.total)}`,
      picture: { item: latest.lines[0].item, count },
    },
  };
}

const TICKET_TITLE = 'Free drink';

export function ticketView(freeItem: MenuItemId | null) {
  if (freeItem === null) {
    return {
      title: TICKET_TITLE,
      line: 'Any drink, on the house',
      label: 'Free drink, any drink, on the house',
    };
  }
  const { name } = itemOf(freeItem);
  return {
    title: TICKET_TITLE,
    line: `On your ${name}`,
    label: `Free drink, on the house, used on your ${name}`,
  };
}

/** Before tax: the tax shows from Your order on. */
export const pillAmount = (order: { subtotal: Cents; discount: Cents }): Cents =>
  order.subtotal - order.discount;

export function pillView(
  order: { count: number; subtotal: Cents; discount: Cents },
  tabOpen: boolean,
) {
  const action = tabOpen ? 'Add to tab' : 'View order';
  const amount = totalText(pillAmount(order));
  return { action, amount, label: `${action}, ${items(order.count)}, ${amount}` };
}
