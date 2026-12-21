import { t } from '@/copy';
import { formatMoney, formatMoneyOff } from '@/format';
import { itemOf } from '@/order/menu';
import { tabMoney } from '@/order/money';
import type { Menu, MenuItemId, OrderMoney, OrderState } from '@/order/types';

import { totalText } from './order-view';
import type { SumView } from './receipt-view';

type Placed = Pick<OrderState, 'cart' | 'tab' | 'table' | 'round'>;

export interface YourOrderLineView {
  item: MenuItemId;
  name: string;
  picture: string;
  price: string;
  was: string | null;
  count: number;
}

export function yourOrderView(
  menu: Menu,
  { cart, tab, table, round }: Placed,
  money: OrderMoney & { freeItems: readonly MenuItemId[] },
) {
  const copy = t().order;
  const coupon = {
    label: copy.sums.coupon(money.freeItems.length),
    amount: formatMoneyOff(money.discount),
  };
  const nowhere = table === null && round === null;
  return {
    lines: cart.map(({ item, count }): YourOrderLineView => {
      const { name, price, picture } = itemOf(menu, item);
      const free = money.freeItems.filter((other) => other === item).length;
      const full = price * count;
      return {
        item,
        name,
        picture,
        count,
        price: free > 0 ? totalText(full - free * price) : formatMoney(full),
        was: free > 0 ? formatMoney(full) : null,
      };
    }),
    sums: [
      { label: copy.sums.subtotal, amount: formatMoney(money.subtotal) },
      ...(money.discount > 0 ? [coupon] : []),
      { label: copy.sums.tax, amount: formatMoney(money.tax) },
    ] satisfies SumView[],
    total: totalText(money.total),
    nowhere,
    button: nowhere
      ? copy.yourOrder.scanTable
      : copy.yourOrder.place(tab !== null, totalText(money.total)),
    tabAfter: tab ? formatMoney(tabMoney(tab).total + money.total) : null,
  };
}
