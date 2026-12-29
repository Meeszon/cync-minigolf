import { t } from '@/copy';
import { formatClockTime, formatDay, formatMoney, formatMoneyOff } from '@/format';
import type { PlacedLine, PlacedOrder } from '@/order/types';

import { totalText } from './order-view';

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

export const orderTime = (order: PlacedOrder): string =>
  withTable(formatClockTime(order.at), order.table);

function orderDay(at: number, now: number): string {
  const { today, onDay } = t().order.receipt;
  const time = formatClockTime(at);
  const sameDay = new Date(at).toDateString() === new Date(now).toDateString();
  return sameDay ? today(time) : onDay(formatDay(at), time);
}

export const lineKey = ({ item, name, price }: PlacedLine): string => `${item} ${price} ${name}`;

export const lineViews = (lines: readonly PlacedLine[]): LineView[] =>
  lines.map((line) => ({
    key: lineKey(line),
    count: t().order.times(line.count),
    name: line.name,
    price: totalText(line.price * line.count),
  }));

export function orderLineViews(order: PlacedOrder): LineView[] {
  const { discount } = order.money;
  const coupon = {
    key: 'coupon',
    count: '',
    name: t().order.coupon.line(order.freeItems.length),
    price: formatMoneyOff(discount),
  };
  return [...lineViews(order.lines), ...(discount > 0 ? [coupon] : [])];
}

export function receiptView(order: PlacedOrder, now = Date.now()) {
  const { subtotal, tax, total } = order.money;
  const copy = t().order;
  return {
    when: withTable(orderDay(order.at, now), order.table),
    lines: orderLineViews(order),
    sums: [
      { label: copy.sums.subtotal, amount: formatMoney(subtotal) },
      { label: copy.sums.tax, amount: formatMoney(tax) },
    ] satisfies SumView[],
    total: formatMoney(total),
  };
}
