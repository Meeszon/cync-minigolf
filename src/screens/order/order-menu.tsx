import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { useBottomNavSpace } from '@/components/nav/bottom-nav';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { useOrder } from '@/order/app-order';
import { cartMoney } from '@/order/cart';
import { useTheme } from '@/theme/theme-provider';

import { CategoryTabs } from './category-tabs';
import { CouponTicket } from './coupon-ticket';
import { EdgeFade } from './edge-fade';
import { ItemLists } from './item-lists';
import { menuLayout } from './order-menu-layout';
import { OrderPill } from './order-pill';
import { OrderStatus } from './order-status';
import { statusView, type StatusTile } from './order-view';

interface OrderMenuProps {
  /** Your order is over it. */
  away: boolean;
  /** Print colour of the player who earned the coupon. */
  couponPrint: string | null;
  onOpen: (sheet: StatusTile['opens']) => void;
  onReview: () => void;
}

/** The title, the coupon and the tabs hold still; only the cards scroll, under the tabs. */
export function OrderMenu({ away, couponPrint, onOpen, onReview }: OrderMenuProps) {
  const theme = useTheme();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const { tab, paid, table, round, category, setCategory } = useOrder(
    useShallow(({ tab, paid, table, round, category, setCategory }) => ({
      tab,
      paid,
      table,
      round,
      category,
      setCategory,
    })),
  );
  const money = useOrder(cartMoney);
  const { nav, segments } = menuLayout;

  return (
    <>
      <View
        testID="order-menu"
        style={[styles.fill, { paddingTop: headerBottom + menuLayout.belowHeader }]}
      >
        <View style={{ paddingHorizontal: theme.layout.screenInset }}>
          <OrderStatus view={statusView({ tab, paid, table, round })} onOpen={onOpen} />
          <CouponTicket
            shown={round?.coupon ?? false}
            away={away}
            print={couponPrint ?? theme.colors.ink}
            freeItem={money.freeItem}
          />
          <View style={{ marginTop: segments.above }}>
            <CategoryTabs active={category} onPick={setCategory} />
          </View>
        </View>
        <View style={styles.fill}>
          <EdgeFade
            top={segments.fade}
            bottomGone={navSpace + nav.fadeGone}
            bottomFull={navSpace + nav.fadeFull}
          >
            <ItemLists active={category} away={away} />
          </EdgeFade>
        </View>
      </View>
      <OrderPill money={money} tabOpen={tab !== null} onPress={onReview} />
    </>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
