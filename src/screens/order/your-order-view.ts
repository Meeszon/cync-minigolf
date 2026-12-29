import type { IconName } from '@/components/icon';
import { t } from '@/copy';
import { formatMoney, formatMoneyOff } from '@/format';
import { cardEnding, cardLabel } from '@/order/card';
import { itemOf } from '@/order/menu';
import { tabMoney } from '@/order/money';
import type {
  CardBrand,
  Menu,
  MenuItemId,
  OrderMoney,
  OrderState,
  PaymentCard,
} from '@/order/types';

import { totalText } from './order-view';
import type { SumView } from './receipt-view';

type Placed = Pick<OrderState, 'cart' | 'tab' | 'table' | 'round'>;

export interface YourOrderLineView {
  item: MenuItemId;
  name: string;
  picture: string;
  price: string;
  was: string | null;
  label: string;
  count: number;
}

export interface TileView {
  label: string;
  value: string;
  mark: { icon: IconName } | { brand: CardBrand };
  empty: boolean;
  said: string;
  hint?: string;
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
      const toPay = totalText(full - free * price);
      const was = free > 0 ? formatMoney(full) : null;
      const label = copy.yourOrder.line(count, name, toPay, was);
      return { item, name, picture, count, price: toPay, was, label };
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

export function cardTile(card: PaymentCard | null, tabAfter: string | null): TileView {
  const copy = t().order.tile;
  const named = card ? cardLabel(card) : null;
  return {
    label: tabAfter ? copy.onTab : copy.openOn,
    value: card ? cardEnding(card) : copy.addCard,
    mark: card ? { brand: card.brand } : { icon: 'plus' },
    empty: card === null,
    said: tabAfter && named ? copy.onTabLabel(named, tabAfter) : copy.openOnLabel(named),
    hint: tabAfter ? copy.tabHint : copy.cardsHint,
  };
}
