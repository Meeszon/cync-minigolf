import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { MenuItemId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { ItemPicture } from './item-picture';
import { ItemStepper } from './item-stepper';
import { itemCardLayout as card, menuColors } from './order-menu-layout';

interface ItemCardProps {
  item: MenuItemId;
  /** The item's picture key. */
  picture: string;
  name: string;
  detail?: string;
  price: string;
  /** The price the coupon struck. */
  was?: string | null;
  /** Read instead of the words, when given. */
  label?: string;
  count: number;
  countLabel: string;
  onAdd: () => void;
  onRemove: () => void;
}

/** A menu item or a Your order line: the picture, its words, a stepper. */
export function ItemCard({
  item,
  picture,
  name,
  detail,
  price,
  was,
  label,
  count,
  countLabel,
  onAdd,
  onRemove,
}: ItemCardProps) {
  const theme = useTheme();
  const roomy = useRoomWithoutMinus(count, theme.motion.orderMenu.stepper.fade);
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.listBox }]}>
      <View style={styles.picture} pointerEvents="none">
        <ItemPicture picture={picture} size={card.picture} />
      </View>
      <View
        style={[styles.words, { marginRight: roomy ? PLUS_ONLY : STEPPER }]}
        accessible
        accessibilityRole="text"
        accessibilityLabel={label}
      >
        <ThemedText variant="orderLineName" numberOfLines={1}>
          {name}
        </ThemedText>
        {detail ? (
          <ThemedText
            variant="couponLine"
            color={menuColors.line}
            numberOfLines={1}
            style={styles.detail}
          >
            {detail}
          </ThemedText>
        ) : null}
        <View style={styles.price}>
          <ThemedText variant="listValue" numberOfLines={1} style={styles.tabular}>
            {price}
          </ThemedText>
          {was ? (
            <ThemedText
              variant="couponLine"
              color={menuColors.struck}
              style={[styles.tabular, styles.was]}
            >
              {was}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <View style={styles.stepper}>
        <ItemStepper
          id={item}
          name={name}
          count={count}
          countLabel={countLabel}
          onAdd={onAdd}
          onRemove={onRemove}
        />
      </View>
    </View>
  );
}

const { button, count: countWidth } = card.stepper;
const PLUS_ONLY = button + card.gap;
const STEPPER = 2 * button + countWidth + card.gap;

/** At 0 the words run up to the +; they give the room back before − fades in, and take it after − has faded out. */
function useRoomWithoutMinus(count: number, fadeMs: number): boolean {
  const [roomy, setRoomy] = useState(count === 0);
  const [prevCount, setPrevCount] = useState(count);
  if (count !== prevCount) {
    setPrevCount(count);
    if (count > 0 && roomy) setRoomy(false);
  }
  useEffect(() => {
    if (count > 0) return;
    const timer = setTimeout(() => setRoomy(true), fadeMs);
    return () => clearTimeout(timer);
  }, [count, fadeMs]);
  return roomy;
}

const styles = StyleSheet.create({
  card: {
    height: card.height,
    borderRadius: card.radius,
    flexDirection: 'row',
    alignItems: 'center',
    gap: card.gap,
    padding: card.pad,
  },
  picture: {
    alignSelf: 'flex-end',
    marginBottom: -card.pictureSink,
  },
  words: {
    flex: 1,
    minWidth: 0,
  },
  stepper: {
    position: 'absolute',
    right: card.pad,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  detail: {
    marginTop: card.detailGap,
  },
  price: {
    marginTop: card.priceGap,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: card.wasGap,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  was: {
    textDecorationLine: 'line-through',
  },
});
