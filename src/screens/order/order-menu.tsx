import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useBottomNavSpace } from '@/components/nav/bottom-nav';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { SEGMENTS } from '@/components/segmented-tabs';
import { colorsOf } from '@/domain';
import { useOrder } from '@/order/app-order';
import { cartMoney } from '@/order/cart';
import { menuOf } from '@/order/menu';
import type { MenuCategoryId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { CategoryTabs } from './category-tabs';
import { CouponTicket } from './coupon-ticket';
import { ItemLists } from './item-lists';
import { MenuMask } from './menu-mask';
import { menuLayout } from './order-menu-layout';
import { OrderPill } from './order-pill';
import { OrderStatus } from './order-status';
import type { StatusTile } from './order-view';
import { useMenuScroll } from './use-menu-scroll';
import { useStatus } from './use-status';
import { useTicketMotion } from './use-ticket-motion';

interface OrderMenuProps {
  away: boolean;
  covered: boolean;
  onOpen: (sheet: StatusTile['opens']) => void;
  onReview: () => void;
}

export function OrderMenu({ away, covered, onOpen, onReview }: OrderMenuProps) {
  const theme = useTheme();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const tabOpen = useOrder((s) => s.tab !== null);
  const category = useOrder((s) => s.category);
  const setCategory = useOrder((s) => s.setCategory);
  const menu = useOrder(menuOf);
  const hasTabs = menu.length > 1;
  const tabsHeight = hasTabs ? SEGMENTS.height : 0;
  const status = useStatus(covered);
  const money = useOrder(cartMoney);
  const coupons = useOrder((s) => s.coupons.length);
  const colorName = useOrder((s) => s.coupons[0]?.colorName);
  const ticket = useTicketMotion(coupons > 0, away);
  const {
    ref,
    onScroll,
    scrollY,
    onStatusLayout,
    contentTop,
    listsMinHeight,
    tabsTop,
    tabsStyle,
    underHeaderStyle,
    strength,
    lift,
    leave,
  } = useMenuScroll(ticket.open, tabsHeight);
  const { nav, segments } = menuLayout;
  const inset = theme.layout.screenInset;

  const pick = (next: MenuCategoryId) => {
    if (next !== category) leave(category);
    setCategory(next);
  };

  return (
    <>
      <Animated.ScrollView
        ref={ref}
        testID="order-menu"
        onScroll={onScroll}
        scrollEventThrottle={16}
        scrollsToTop={!away}
        showsVerticalScrollIndicator={false}
        style={styles.fill}
      >
        {/* In the content, so they scroll natively until they stick; first, for VoiceOver. */}
        {hasTabs ? (
          <Animated.View style={[styles.tabs, { left: inset, right: inset }, tabsStyle]}>
            <CategoryTabs menu={menu} active={category} onPick={pick} />
          </Animated.View>
        ) : null}
        <MenuMask
          edges={{
            topGone: headerBottom,
            topFull: contentTop,
            bottomGone: navSpace + nav.fadeGone,
            bottomFull: navSpace + nav.fadeFull,
          }}
          scrollY={scrollY}
          tabsTop={tabsTop}
          tabsHeight={tabsHeight}
          strength={strength}
        >
          <View style={{ paddingTop: contentTop, paddingHorizontal: inset }}>
            <View onLayout={onStatusLayout}>
              <OrderStatus view={status} onOpen={onOpen} />
            </View>
            <CouponTicket
              shown={coupons > 0}
              motion={ticket}
              print={colorName ? colorsOf(colorName).print : theme.colors.ink}
              coupons={coupons}
              freeItems={money.freeItems}
            />
            <View style={{ height: segments.above + tabsHeight }} />
            <View
              style={[
                clippedBelow,
                {
                  minHeight: listsMinHeight,
                  paddingTop: hasTabs ? segments.below : 0,
                  paddingBottom: navSpace + nav.listEnd,
                },
              ]}
            >
              <ItemLists menu={menu} active={category} lift={lift} />
            </View>
          </View>
        </MenuMask>
        {/* Takes the taps masked cards would still get; in the content, so a drag here scrolls. */}
        <Animated.View style={[styles.underHeader, { height: headerBottom }, underHeaderStyle]} />
      </Animated.ScrollView>
      <OrderPill money={money} tabOpen={tabOpen} onPress={onReview} />
    </>
  );
}

// In a browser the lists put away would still add their length to the scroll.
const clippedBelow = Platform.OS === 'web' ? ({ overflowY: 'clip' } as ViewStyle) : null;

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  tabs: {
    position: 'absolute',
    top: -menuLayout.sticky.aboveTabs,
    paddingTop: menuLayout.sticky.aboveTabs,
    zIndex: 1,
  },
  underHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
