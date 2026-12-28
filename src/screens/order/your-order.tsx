import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { EdgeFade } from '@/components/edge-fade';
import { FadeSwapView, haptics } from '@/components/motion';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { useScreenSize } from '@/components/screen/use-screen-size';
import { ThemedText } from '@/components/themed-text';
import { useOrder } from '@/order/app-order';
import { cartMoney } from '@/order/cart';
import { menuOf } from '@/order/menu';
import { spread } from '@/theme/screen-size';
import { useTheme } from '@/theme/theme-provider';

import { BusyButton } from './busy-button';
import { ItemCard } from './item-card';
import { Rule, SumRows, TotalRow } from './money-rows';
import { DesignSwitch } from './place-designs/design-switch';
import { usePlaceDesign } from './place-designs/place-designs';
import { placeTile } from './place-view';
import { RefusedNote } from './refused-note';
import { TickingNumber } from './ticking-number';
import { useKept } from './use-kept';
import { yourOrderLayout as layout } from './your-order-layout';
import { cardTile, yourOrderView } from './your-order-view';

interface YourOrderProps {
  onCards: () => void;
  onTab: () => void;
  onScan: () => void;
  onWhere: () => void;
  onPlaced: () => void;
  scrollY?: SharedValue<number>;
}

export function YourOrder({ onCards, onTab, onScan, onWhere, onPlaced, scrollY }: YourOrderProps) {
  const copy = useCopy().order;
  const theme = useTheme();
  const { roomY } = useScreenSize();
  const top = useHeaderBottom() + layout.top + spread(roomY, layout.room).top;
  const { Stack, taller } = usePlaceDesign();
  const { bottom, side } = useEdges(taller);
  const menu = useOrder(menuOf);
  const current = useOrder((s) => s);
  const filled = current.cart.length > 0;
  const order = useKept(current, filled);
  const money = cartMoney(order);
  const view = yourOrderView(menu, order, money);
  const [listRef, onScroll] = useListScroll(filled, scrollY);
  const [failed, setFailed] = useState(false);
  if (failed && current.refused === null) setFailed(false);
  const refused = failed ? order.refused : null;
  const card =
    order.tab?.card ?? order.cards.find((c) => c.id === order.cardId) ?? order.cards[0] ?? null;
  const room = refused ? layout.refusedRoom : order.tab ? 0 : layout.noteRoom;

  const step = (change: () => void) => {
    haptics.tick();
    change();
  };
  const place = async () => {
    if (view.nowhere) {
      onScan();
      return;
    }
    if (!card) {
      onCards();
      return;
    }
    setFailed(false);
    if (await order.place()) {
      haptics.tap();
      onPlaced();
    } else {
      haptics.error();
      setFailed(true);
    }
  };

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={order.placing || !filled ? 'none' : 'box-none'}
    >
      <EdgeFade
        top={layout.fadeTop}
        bottomGone={bottom('fadeGone')}
        bottomFull={bottom('fadeFull')}
      >
        <Animated.ScrollView
          ref={listRef}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: top,
            paddingHorizontal: theme.layout.screenInset,
            paddingBottom: bottom('end') + room,
            gap: layout.gap,
          }}
        >
          <DesignSwitch top={top} />
          {view.lines.map((line) => (
            <ItemCard
              key={line.item}
              item={line.item}
              picture={line.picture}
              name={line.name}
              price={line.price}
              was={line.was}
              count={line.count}
              countLabel={copy.yourOrder.count(line.count, line.name)}
              onAdd={() => step(() => order.add(line.item))}
              onRemove={() => step(() => order.remove(line.item))}
            />
          ))}
          <View
            style={[
              styles.money,
              { borderRadius: theme.radii.xl, backgroundColor: theme.colors.listBox },
            ]}
          >
            <SumRows sums={view.sums} />
            <Rule />
            <TotalRow label={copy.sums.total}>
              <TickingNumber value={money.total} text={view.total} variant="sheetHeading" />
            </TotalRow>
          </View>
        </Animated.ScrollView>
      </EdgeFade>

      <FadeSwapView
        shown={!order.tab && !refused}
        style={[styles.opens, { bottom: bottom('note') }]}
      >
        <ThemedText variant="couponLine" color={theme.colors.textSecondary}>
          {copy.yourOrder.opensTab}
        </ThemedText>
      </FadeSwapView>
      {refused ? (
        <RefusedNote
          reason={refused}
          during="order"
          onCards={onCards}
          style={[side, { bottom: bottom('note') }]}
        />
      ) : null}
      <View style={[side, { bottom: bottom('tile') }]}>
        <Stack
          place={placeTile(order)}
          card={cardTile(card, view.tabAfter)}
          cardRinged={refused === 'declined'}
          onPlace={onWhere}
          onCard={order.tab ? onTab : onCards}
        />
      </View>
      <BusyButton
        label={view.button}
        busy={order.placing}
        busyLabel={copy.yourOrder.placing}
        onPress={() => void place()}
        style={[side, { bottom: bottom('button') }]}
        testID="order-place"
      />
    </View>
  );
}

function useEdges(taller: number) {
  const { layout: shared } = useTheme();
  const insets = useSafeAreaInsets();
  const { fromBottom, buttonAboveBar, buttonMin } = layout;
  const shift = Math.max(insets.bottom + buttonAboveBar, buttonMin) - fromBottom.button;
  return {
    bottom: (part: keyof typeof fromBottom) =>
      fromBottom[part] + shift + (part === 'button' || part === 'tile' ? 0 : taller),
    side: { position: 'absolute', left: shared.screenInset, right: shared.screenInset } as const,
  };
}

function useListScroll(filled: boolean, scrollY?: SharedValue<number>) {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const own = useSharedValue(0);
  const y = scrollY ?? own;
  const onScroll = useAnimatedScrollHandler((event) => {
    y.set(event.contentOffset.y);
  });
  const wasFilled = useRef(filled);
  useEffect(() => {
    const refilled = filled && !wasFilled.current;
    wasFilled.current = filled;
    if (!refilled) return;
    scheduleOnUI(() => {
      'worklet';
      scrollTo(ref, 0, 0, false);
      y.set(0);
    });
  }, [filled, ref, y]);
  return [ref, onScroll] as const;
}

const styles = StyleSheet.create({
  money: {
    marginTop: layout.moneyTop,
    paddingVertical: layout.money.padY,
    paddingHorizontal: layout.money.padX,
    gap: layout.money.gap,
  },
  opens: {
    position: 'absolute',
    left: 30,
    right: 30,
  },
});
