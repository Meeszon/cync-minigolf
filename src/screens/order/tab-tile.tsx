import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { cardLabel, cardShort } from '@/order/card';
import type { PaymentCard } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { usePickedFade } from '@/components/sheet/choice-row';
import { yourOrderLayout as layout } from './your-order-layout';

interface TabTileProps {
  /** null: no card added yet. */
  card: PaymentCard | null;
  /** With a tab open: what it comes to with this order. */
  tabAfter: string | null;
  /** The card was declined: a ring points at it. */
  ringed: boolean;
  onPress: () => void;
}

/** The card a first order opens a tab on, or the tab that is open. */
export function TabTile({ card, tabAfter, ringed, onPress }: TabTileProps) {
  const theme = useTheme();
  const ring = usePickedFade(ringed);
  const shape = { borderRadius: theme.radii.lg };
  const top = tabAfter ? 'On your tab' : 'Open a tab on';
  const named = card ? cardLabel(card) : 'a card you add';
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        tabAfter ? `${top}, ${named}, ${tabAfter} with this order` : `${top} ${named}`
      }
      accessibilityHint={tabAfter ? 'Opens your tab' : 'Opens your cards'}
      testID="order-tile"
      style={[styles.tile, shape, { backgroundColor: theme.colors.listBox }]}
    >
      <View style={styles.text}>
        <ThemedText variant="couponLine" color={theme.colors.textSecondary}>
          {top}
        </ThemedText>
        <ThemedText variant="orderRowBold" numberOfLines={1}>
          {card ? cardShort(card) : 'Add a card'}
        </ThemedText>
      </View>
      {tabAfter ? (
        <ThemedText variant="orderCount">{tabAfter}</ThemedText>
      ) : (
        <Icon name="chevronRight" size={16} color={theme.colors.text} />
      )}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shape,
          { boxShadow: `inset 0 0 0 2px ${theme.colors.fieldRingActive}` },
          ring,
        ]}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    height: layout.tileHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 14,
  },
  text: {
    flex: 1,
  },
});
