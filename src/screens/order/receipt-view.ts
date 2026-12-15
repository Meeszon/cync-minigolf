import { t } from '@/copy';
import { formatClockTime, formatMoney, formatMoneyOff } from '@/format';
import { itemOf } from '@/order/menu';
import { lineTotal } from '@/order/money';
import type { Menu, OrderLine, PlacedOrder } from '@/order/types';

export interface LineView {
  key: string;
  count: string;
  name: string;
  price: string;
}

export interface SumView {
  label: string;
  amount: string;
}

const withTable = (text: string, table: number | null): string =>
  table === null ? text : t().order.receipt.atTable(text, t().order.table(table));

/** "7:54 PM · Table 12". */
export const orderTime = (order: PlacedOrder): string =>
  withTable(formatClockTime(order.at), order.table);

export const lineViews = (menu: Menu, lines: readonly OrderLine[]): LineView[] =>
  lines.map((line) => ({
    key: line.item,
    count: t().order.times(line.count),
    name: itemOf(menu, line.item).name,
    price: formatMoney(lineTotal(menu, line)),
  }));

/** An order's lines, and the coupon's line when it paid for one. */
export function orderLineViews(menu: Menu, order: PlacedOrder): LineView[] {
  const { discount } = order.money;
  const { coupon: words } = t().order;
  const coupon = {
    key: 'coupon',
    count: '',
    name: words.line(words.prize),
    price: formatMoneyOff(discount),
  };
  return [...lineViews(menu, order.lines), ...(discount > 0 ? [coupon] : [])];
}

export function receiptView(menu: Menu, order: PlacedOrder) {
  const { subtotal, tax, total } = order.money;
  const copy = t().order;
  return {
    when: copy.receipt.when(orderTime(order)),
    lines: orderLineViews(menu, order),
    sums: [
      { label: copy.sums.subtotal, amount: formatMoney(subtotal) },
      { label: copy.sums.tax, amount: formatMoney(tax) },
    ] satisfies SumView[],
    total: formatMoney(total),
  };
}
