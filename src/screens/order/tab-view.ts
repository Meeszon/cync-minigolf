import { t } from '@/copy';
import { formatMoney, formatMoneyOff } from '@/format';
import { tabMoney, tipOf } from '@/order/money';
import type { ClosedTab, PlacedLine, Tab } from '@/order/types';

import {
  lineKey,
  lineViews,
  orderLineViews,
  orderTime,
  type LineView,
  type SumView,
} from './receipt-view';

export const FIRST_TIP = 18;
const TIPS = [0, 15, FIRST_TIP, 20] as const;

export interface TabGroup {
  id: string;
  time: string;
  delivered: boolean;
  lines: LineView[];
}

export interface TipOption {
  percent: number;
  label: string;
  amount: string;
}

export const tabGroups = (tab: Tab): TabGroup[] =>
  tab.orders.map((order) => ({
    id: order.id,
    time: orderTime(order),
    delivered: order.delivered,
    lines: orderLineViews(order),
  }));

export function tipOptions(tab: Tab): TipOption[] {
  const copy = t().order.closing;
  return TIPS.map((percent) => ({
    percent,
    label: percent === 0 ? copy.noTip : copy.percent(percent),
    amount: formatMoney(tipOf(tab, percent), { whole: percent === 0 }),
  }));
}

export function closingView(tab: Tab, tipPercent: number) {
  const soFar = tabMoney(tab).total;
  const tip = tipOf(tab, tipPercent);
  const { sums, closing, tab: open } = t().order;
  const total = soFar + tip;
  return {
    sums: [
      { label: sums.tabSoFar, amount: formatMoney(soFar) },
      { label: sums.tip(tipPercent), amount: formatMoney(tip) },
    ] satisfies SumView[],
    total,
    button: total === 0 ? open.close : closing.pay(formatMoney(total)),
  };
}

export function allLines(tab: Tab): PlacedLine[] {
  const lines = new Map<string, PlacedLine>();
  for (const line of tab.orders.flatMap((order) => order.lines)) {
    const key = lineKey(line);
    lines.set(key, { ...line, count: line.count + (lines.get(key)?.count ?? 0) });
  }
  return [...lines.values()];
}

export function closedView({ tab, tip, tipPercent, total }: ClosedTab) {
  const copy = t().order;
  const { sums } = copy;
  const money = tabMoney(tab);
  const freeItems = tab.orders.reduce((n, order) => n + order.freeItems.length, 0);
  const coupon = { label: sums.coupon(freeItems), amount: formatMoneyOff(money.discount) };
  return {
    orders: copy.closed.orders(tab.orders.length),
    lines: lineViews(allLines(tab)),
    sums: [
      { label: sums.subtotal, amount: formatMoney(money.subtotal) },
      ...(money.discount > 0 ? [coupon] : []),
      { label: sums.tax, amount: formatMoney(money.tax) },
      { label: sums.tip(tipPercent), amount: formatMoney(tip) },
    ] satisfies SumView[],
    paid: formatMoney(total),
  };
}
