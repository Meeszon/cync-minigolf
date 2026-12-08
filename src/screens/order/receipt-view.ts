import { itemOf } from '@/order/menu';
import { lineTotal, usd } from '@/order/money';
import type { Cents, OrderLine, PlacedOrder } from '@/order/types';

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

export const lineViews = (lines: readonly OrderLine[]): LineView[] =>
  lines.map((line) => ({
    key: line.item,
    count: `${line.count}×`,
    name: itemOf(line.item).name,
    price: usd(lineTotal(line)),
  }));

export function receiptView(order: PlacedOrder) {
  const { subtotal, discount, tax, total } = order.money;
  const coupon = {
    key: 'coupon',
    count: '',
    name: 'Coupon · Free drink',
    price: minusUsd(discount),
  };
  return {
    when: `Today, ${orderTime(order)}`,
    lines: [...lineViews(order.lines), ...(discount > 0 ? [coupon] : [])],
    sums: [
      { label: 'Subtotal', amount: usd(subtotal) },
      { label: 'Sales tax', amount: usd(tax) },
    ] satisfies SumView[],
    total: usd(total),
  };
}
