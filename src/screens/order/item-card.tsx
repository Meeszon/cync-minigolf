import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { FitLine } from '@/components/fit-line';
import { ThemedText } from '@/components/themed-text';
import type { MenuItemId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { ItemPicture } from './item-picture';
import { ItemStepper } from './item-stepper';
import { itemCardLayout as card, menuColors } from './order-menu-layout';
import { useRoomWithoutMinus } from './use-room-without-minus';

interface ItemCardProps {
  item: MenuItemId;
  picture: string;
  name: string;
  smallPicture?: boolean;
  detail?: string;
  price: string;
  was?: string | null;
  label?: string;
  count: number;
  countLabel: string;
  onAdd: () => void;
  onRemove: () => void;
}

export function ItemCard({
  item,
  picture,
  name,
  smallPicture = false,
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
  const narrow = useWindowDimensions().width < card.narrow.below;
  const roomy = useRoomWithoutMinus(count, theme.motion.orderMenu.stepper.fade);
  const pictureSize = smallPicture ? card.smallPicture : card.picture;
  return (
    <View style={[styles.card, { backgroundColor: theme.colors.listBox }]}>
      <View style={smallPicture ? null : styles.sunk} pointerEvents="none">
        <ItemPicture picture={picture} size={narrow ? card.narrow.picture : pictureSize} />
      </View>
      <View
        style={[styles.words, { marginRight: roomy ? PLUS_ONLY : STEPPER }]}
        accessible
        accessibilityRole="text"
        accessibilityLabel={label}
      >
        <ThemedText variant="orderLineName" numberOfLines={1} style={styles.text}>
          {name}
        </ThemedText>
        {detail ? (
          <ThemedText
            variant="couponLine"
            color={menuColors.line}
            numberOfLines={1}
            style={[styles.text, styles.detail]}
          >
            {detail}
          </ThemedText>
        ) : null}
        <View style={styles.priceRoom}>
          <FitLine>
            <View style={styles.price}>
              <ThemedText variant="listValue" numberOfLines={1} style={styles.tabular}>
                {price}
              </ThemedText>
              {was ? (
                <ThemedText
                  variant="couponLine"
                  color={menuColors.struck}
                  numberOfLines={1}
                  style={[styles.tabular, styles.was]}
                >
                  {was}
                </ThemedText>
              ) : null}
            </View>
          </FitLine>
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

const styles = StyleSheet.create({
  card: {
    height: card.height,
    borderRadius: card.radius,
    flexDirection: 'row',
    alignItems: 'center',
    gap: card.gap,
    padding: card.pad,
  },
  sunk: {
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
  text: {
    textAlign: 'left',
  },
  detail: {
    marginTop: card.detailGap,
  },
  priceRoom: {
    marginTop: card.priceGap,
  },
  price: {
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
