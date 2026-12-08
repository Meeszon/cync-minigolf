import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { haptics } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { orderStore, useOrder } from '@/order/app-order';
import { cartMoney, countIn } from '@/order/cart';
import { usd } from '@/order/money';
import type { MenuItem } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { ItemPicture } from './item-picture';
import { ItemStepper } from './item-stepper';
import { menuColors, menuLayout } from './order-menu-layout';

const { card } = menuLayout;

export const ItemCard = memo(function ItemCard({ item }: { item: MenuItem }) {
  const theme = useTheme();
  const count = useOrder((state) => countIn(state.cart, item.id));
  const free = useOrder((state) => cartMoney(state).freeItem === item.id);
  const price = usd(item.price);

  const step = (change: 'add' | 'remove') => {
    haptics.tick();
    orderStore.getState()[change](item.id);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.listBox }]}>
      <View style={styles.picture} pointerEvents="none">
        <ItemPicture item={item.id} size={card.picture} />
      </View>
      <View style={styles.words} pointerEvents="box-none">
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${item.name}, ${item.detail}, ${free ? `free, was ${price}` : price}`}
        >
          <ThemedText variant="itemName" numberOfLines={1}>
            {item.name}
          </ThemedText>
          <ThemedText
            variant="couponLine"
            color={theme.colors.textSecondary}
            numberOfLines={1}
            style={styles.detail}
          >
            {item.detail}
          </ThemedText>
          <View style={styles.price}>
            <ThemedText variant="orderSum" numberOfLines={1}>
              {free ? 'Free' : price}
            </ThemedText>
            {free ? (
              <ThemedText variant="seatLabel" color={menuColors.struck} style={styles.was}>
                {price}
              </ThemedText>
            ) : null}
          </View>
        </View>
        <ItemStepper
          id={item.id}
          name={item.name}
          count={count}
          onAdd={() => step('add')}
          onRemove={() => step('remove')}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    height: card.height,
    borderRadius: card.radius,
    overflow: 'hidden',
  },
  picture: {
    position: 'absolute',
    right: card.pictureRight,
    bottom: 0,
  },
  words: {
    width: card.words,
    height: card.height,
    padding: card.pad,
    justifyContent: 'space-between',
  },
  detail: {
    marginTop: card.detailGap,
  },
  price: {
    marginTop: card.priceGap,
    flexDirection: 'row',
    alignItems: 'center',
    gap: card.wasGap,
  },
  was: {
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
});
