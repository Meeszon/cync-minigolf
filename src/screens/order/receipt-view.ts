import { COUPON_PRIZE } from '@/order/coupon-view';
import { itemOf } from '@/order/menu';
import { lineTotal, usd } from '@/order/money';
import type { Cents, Menu, OrderLine, PlacedOrder } from '@/order/types';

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

export const minusUsd = (cents: Cents): string => `−${usd(cents)}`;

export function clockTime(at: number): string {
  const date = new Date(at);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

const withTable = (text: string, table: number | null): string =>
  table === null ? text : `${text} · Table ${table}`;

/** "7:54 PM · Table 12". */
export const orderTime = (order: PlacedOrder): string =>
  withTable(clockTime(order.at), order.table);

export const lineViews = (menu: Menu, lines: readonly OrderLine[]): LineView[] =>
  lines.map((line) => ({
    key: line.item,
    count: `${line.count}×`,
    name: itemOf(menu, line.item).name,
    price: usd(lineTotal(menu, line)),
  }));

/** An order's lines, and the coupon's line when it paid for one. */
export function orderLineViews(menu: Menu, order: PlacedOrder): LineView[] {
  const { discount } = order.money;
  const coupon = {
    key: 'coupon',
    count: '',
    name: `Coupon · ${COUPON_PRIZE}`,
    price: minusUsd(discount),
  };
  return [...lineViews(menu, order.lines), ...(discount > 0 ? [coupon] : [])];
}

export function receiptView(menu: Menu, order: PlacedOrder) {
  const { subtotal, tax, total } = order.money;
  return {
    when: `Today, ${orderTime(order)}`,
    lines: orderLineViews(menu, order),
    sums: [
      { label: 'Subtotal', amount: usd(subtotal) },
      { label: 'Sales tax', amount: usd(tax) },
    ] satisfies SumView[],
    total: usd(total),
  };
}
