import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, type SharedValue } from 'react-native-reanimated';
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
  scrollRef: Ref<Animated.ScrollView>;
  scrollY: SharedValue<number>;
  /** Your order is over it. */
  away: boolean;
  /** Print colour of the player who earned the coupon. */
  couponPrint: string | null;
  onOpen: (sheet: StatusTile['opens']) => void;
  onReview: () => void;
}

export function OrderMenu({
  scrollRef,
  scrollY,
  away,
  couponPrint,
  onOpen,
  onReview,
}: OrderMenuProps) {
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
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));
  const { nav, segments } = menuLayout;

  return (
    <>
      <EdgeFade
        top={headerBottom - theme.layout.iconButtonSize}
        bottomGone={navSpace + nav.fadeGone}
        bottomFull={navSpace + nav.fadeFull}
      >
        <Animated.ScrollView
          ref={scrollRef}
          testID="order-menu"
          onScroll={onScroll}
          scrollEventThrottle={16}
          scrollsToTop={!away}
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={{
            paddingTop: headerBottom + menuLayout.belowHeader,
            paddingHorizontal: theme.layout.screenInset,
            paddingBottom: navSpace + nav.listEnd,
          }}
        >
          <OrderStatus view={statusView({ tab, paid, table, round })} onOpen={onOpen} />
          <CouponTicket
            shown={round?.coupon ?? false}
            away={away}
            print={couponPrint ?? theme.colors.ink}
            freeItem={money.freeItem}
          />
          <View style={{ marginTop: segments.above, marginBottom: segments.below }}>
            <CategoryTabs active={category} onPick={setCategory} />
          </View>
          <ItemLists active={category} />
        </Animated.ScrollView>
      </EdgeFade>
      <OrderPill money={money} tabOpen={tab !== null} onPress={onReview} />
    </>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
});
