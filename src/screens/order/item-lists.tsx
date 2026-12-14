import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { haptics, SideGlideView, type Place } from '@/components/motion';
import { orderStore, useOrder } from '@/order/app-order';
import { cartMoney, countIn } from '@/order/cart';
import { MENU } from '@/order/menu';
import { usd } from '@/order/money';
import type { MenuCategoryId, MenuItem } from '@/order/types';

import { ItemCard } from './item-card';
import { itemCardLayout } from './order-menu-layout';
import { useAfterOpening } from './use-built';

const AFTER_OPENING_MS = 500;

/** The other categories mount once the page has come in, so their pictures are ready on a tap. */
export function ItemLists({ active }: { active: MenuCategoryId }) {
  const all = useAfterOpening(AFTER_OPENING_MS);

  const index = MENU.findIndex((category) => category.id === active);
  return (
    <View>
      {MENU.map((category, i) => {
        const place = Math.sign(i - index) as Place;
        if (place !== 0 && !all) return null;
        return (
          <SideGlideView
            key={category.id}
            testID={`items-${category.id}`}
            place={place}
            inDelay={0}
            style={[styles.list, place !== 0 && styles.away]}
          >
            {category.items.map((item) => (
              <MenuCard key={item.id} item={item} />
            ))}
          </SideGlideView>
        );
      })}
    </View>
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
