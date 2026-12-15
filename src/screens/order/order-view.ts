import { t } from '@/copy';
import { formatMoney } from '@/format';
import { itemOf } from '@/order/menu';
import { countOf, tabMoney } from '@/order/money';
import type { Cents, Menu, OrderState } from '@/order/types';

type Where = Pick<OrderState, 'table' | 'round'>;

export function whereLine({ table, round }: Where): string {
  const copy = t().order.status;
  if (table !== null) return copy.toTable(table);
  return round ? copy.toHole : copy.scanTable;
}

export function whereLabel({ table, round }: Where): string {
  const copy = t().order.header;
  const where = table !== null ? copy.atTable(table) : round ? copy.atHole : copy.nowhere;
  return copy.where(where);
}

/** An order's total as it is shown everywhere: "Free" for nothing to pay. */
export const totalText = (cents: Cents): string =>
  cents === 0 ? t().order.free : formatMoney(cents);

export interface StatusTile {
  opens: 'receipt' | 'tab';
  label: string;
  /** null: a receipt in place of the picture. */
  picture: { key: string; count: number } | null;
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

export function statusView(
  menu: Menu,
  state: Where & Pick<OrderState, 'tab' | 'paid'>,
): StatusView {
  const { tab, paid } = state;
  const copy = t().order;
  if (!tab) {
    const still = { shimmer: null, tile: null };
    return paid === null
      ? { key: 'menu', title: copy.status.menu, line: whereLine(state), ...still }
      : {
          key: 'closed',
          title: copy.status.closed,
          line: copy.status.paid(formatMoney(paid)),
          ...still,
        };
  }
  const latest = tab.orders[tab.orders.length - 1];
  if (latest.delivered) {
    const soFar = formatMoney(tabMoney(tab).total);
    return {
      key: 'open',
      title: copy.status.open,
      shimmer: null,
      line: copy.status.soFar(soFar),
      tile: { opens: 'tab', label: copy.status.tab(soFar), picture: null },
    };
  }
  const count = countOf(latest.lines);
  return {
    key: `preparing ${latest.id}`,
    title: copy.status.placed,
    shimmer: copy.preparing,
    line: latest.table === null ? copy.status.bringOut : copy.status.forTable(latest.table),
    tile: {
      opens: 'receipt',
      label: copy.status.receipt(count, formatMoney(latest.money.total)),
      picture: { key: itemOf(menu, latest.lines[0].item).picture, count },
    },
  };
}

/** Before tax: the tax shows from Your order on. */
export const pillAmount = (order: { subtotal: Cents; discount: Cents }): Cents =>
  order.subtotal - order.discount;

export function pillView(
  order: { count: number; subtotal: Cents; discount: Cents },
  tabOpen: boolean,
) {
  const copy = t().order.pill;
  const action = tabOpen ? copy.addToTab : copy.view;
  const amount = totalText(pillAmount(order));
  return { action, amount, label: copy.label(action, order.count, amount) };
}
