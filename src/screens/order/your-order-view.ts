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
  /** Its picture key. */
  picture: string;
  price: string;
  /** The price the coupon struck. */
  was: string | null;
  count: number;
}

export function yourOrderView(
  menu: Menu,
  { cart, tab, table, round }: Placed,
  money: OrderMoney & { freeItem: MenuItemId | null },
) {
  const copy = t().order;
  const coupon = { label: copy.sums.coupon, amount: formatMoneyOff(money.discount) };
  const nowhere = table === null && round === null;
  return {
    lines: cart.map(({ item, count }): YourOrderLineView => {
      const { name, price, picture } = itemOf(menu, item);
      const free = money.freeItem === item;
      const full = price * count;
      return {
        item,
        name,
        picture,
        count,
        price: free ? totalText(full - price) : formatMoney(full),
        was: free ? formatMoney(full) : null,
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
    /** What the tab comes to with this order on it. */
    tabAfter: tab ? formatMoney(tabMoney(tab).total + money.total) : null,
  };
}
