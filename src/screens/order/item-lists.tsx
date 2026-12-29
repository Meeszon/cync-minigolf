import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { formatMoney } from '@/format';
import { haptics, SideGlideView, type Place } from '@/components/motion';
import { orderStore, useOrder } from '@/order/app-order';
import { cartMoney, countIn, isAllFree } from '@/order/cart';
import type { Menu, MenuCategory, MenuCategoryId, MenuItem } from '@/order/types';

import { ItemCard } from './item-card';
import { itemCardLayout } from './order-menu-layout';
import { totalText } from './order-view';
import { useAfterOpening } from './use-built';
import type { Lift } from './use-menu-scroll';

const AFTER_OPENING_MS = 500;

interface ItemListsProps {
  menu: Menu;
  active: MenuCategoryId;
  lift: SharedValue<Lift>;
}

export function ItemLists({ menu, active, lift }: ItemListsProps) {
  const all = useAfterOpening(AFTER_OPENING_MS);
  const index = menu.findIndex((category) => category.id === active);
  return (
    <View>
      {menu.map((category, i) => {
        const place = Math.sign(i - index) as Place;
        if (place !== 0 && !all) return null;
        return <ItemList key={category.id} category={category} place={place} lift={lift} />;
      })}
    </View>
  );
}

interface ItemListProps {
  category: MenuCategory;
  place: Place;
  lift: SharedValue<Lift>;
}

function ItemList({ category, place, lift }: ItemListProps) {
  const lifted = useAnimatedStyle(() => {
    const { id, by } = lift.get();
    return { transform: [{ translateY: id === category.id ? -by : 0 }] };
  });
  return (
    // A list away sits over the shown one: it must not take its taps.
    <Animated.View
      pointerEvents={place === 0 ? 'box-none' : 'none'}
      style={[place !== 0 && styles.away, lifted]}
    >
      <SideGlideView testID={`items-${category.id}`} place={place} inDelay={0} style={styles.list}>
        {category.items.map((item) => (
          <MenuCard key={item.id} item={item} />
        ))}
      </SideGlideView>
    </Animated.View>
  );
}

const MenuCard = memo(function MenuCard({ item }: { item: MenuItem }) {
  const count = useOrder((state) => countIn(state.cart, item.id));
  const free = useOrder((state) => isAllFree(state.cart, cartMoney(state).freeItems, item.id));
  const copy = useCopy().order;
  const price = free ? copy.free : totalText(item.price);
  const was = free ? formatMoney(item.price) : null;

  const step = (change: 'add' | 'remove') => {
    haptics.tick();
    orderStore.getState()[change](item.id);
  };

  return (
    <ItemCard
      item={item.id}
      picture={item.picture}
      name={item.name}
      detail={item.description}
      price={price}
      was={was}
      label={copy.menu.item(item.name, item.description, price, was)}
      count={count}
      countLabel={copy.menu.inOrder(count)}
      onAdd={() => step('add')}
      onRemove={() => step('remove')}
    />
  );
});

const styles = StyleSheet.create({
  list: {
    gap: itemCardLayout.gap,
  },
  away: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});
