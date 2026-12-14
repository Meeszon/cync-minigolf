import { memo, useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { scrollTo, useAnimatedRef } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { haptics, SideGlideView, type Place } from '@/components/motion';
import { useBottomNavSpace } from '@/components/nav/bottom-nav';
import { orderStore, useOrder } from '@/order/app-order';
import { cartMoney, countIn } from '@/order/cart';
import { MENU } from '@/order/menu';
import { usd } from '@/order/money';
import type { MenuCategory, MenuCategoryId, MenuItem } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { ItemCard } from './item-card';
import { itemCardLayout, menuLayout } from './order-menu-layout';
import { useAfterOpening } from './use-built';

const AFTER_OPENING_MS = 500;

interface ItemListsProps {
  active: MenuCategoryId;
  /** Your order is over it. */
  away: boolean;
}

/** One scroll per category. The others mount once the page has come in, so their pictures are ready on a tap. */
export function ItemLists({ active, away }: ItemListsProps) {
  const all = useAfterOpening(AFTER_OPENING_MS);
  const index = MENU.findIndex((category) => category.id === active);
  return MENU.map((category, i) => {
    const place = Math.sign(i - index) as Place;
    if (place !== 0 && !all) return null;
    return <ItemList key={category.id} category={category} place={place} away={away} />;
  });
}

interface ItemListProps {
  category: MenuCategory;
  place: Place;
  away: boolean;
}

function ItemList({ category, place, away }: ItemListProps) {
  const theme = useTheme();
  const navSpace = useBottomNavSpace();
  const ref = useAnimatedRef<Animated.ScrollView>();
  const was = useRef(place);

  // Back at its top while it is still out of sight; the list leaving keeps its place as it goes.
  useEffect(() => {
    const comesIn = place === 0 && was.current !== 0;
    was.current = place;
    if (!comesIn) return;
    scheduleOnUI(() => {
      'worklet';
      scrollTo(ref, 0, 0, false);
    });
  }, [place, ref]);

  return (
    <SideGlideView
      testID={`items-${category.id}`}
      place={place}
      inDelay={0}
      style={StyleSheet.absoluteFill}
    >
      <Animated.ScrollView
        ref={ref}
        scrollsToTop={place === 0 && !away}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: menuLayout.segments.below,
          paddingHorizontal: theme.layout.screenInset,
          paddingBottom: navSpace + menuLayout.nav.listEnd,
          gap: itemCardLayout.gap,
        }}
      >
        {category.items.map((item) => (
          <MenuCard key={item.id} item={item} />
        ))}
      </Animated.ScrollView>
    </SideGlideView>
  );
}

const MenuCard = memo(function MenuCard({ item }: { item: MenuItem }) {
  const count = useOrder((state) => countIn(state.cart, item.id));
  const free = useOrder((state) => cartMoney(state).freeItem === item.id);
  const price = usd(item.price);

  const step = (change: 'add' | 'remove') => {
    haptics.tick();
    orderStore.getState()[change](item.id);
  };

  return (
    <ItemCard
      item={item.id}
      name={item.name}
      detail={item.detail}
      price={free ? 'Free' : price}
      was={free ? price : null}
      label={`${item.name}, ${item.detail}, ${free ? `free, was ${price}` : price}`}
      count={count}
      countLabel={`${count} in your order`}
      onAdd={() => step('add')}
      onRemove={() => step('remove')}
    />
  );
});
