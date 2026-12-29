import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { EdgeFade } from '@/components/edge-fade';
import { haptics } from '@/components/motion';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { useScreenSize } from '@/components/screen/use-screen-size';
import { useOrder } from '@/order/app-order';
import { cartMoney } from '@/order/cart';
import { menuOf } from '@/order/menu';
import { spread } from '@/theme/screen-size';
import { useTheme } from '@/theme/theme-provider';

import { BusyButton } from './busy-button';
import { ItemCard } from './item-card';
import { Rule, SumRows, TotalRow } from './money-rows';
import { OrderTiles } from './order-tiles';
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
}

export function YourOrder({ onCards, onTab, onScan, onWhere, onPlaced }: YourOrderProps) {
  const copy = useCopy().order;
  const theme = useTheme();
  const { roomY } = useScreenSize();
  const headerBottom = useHeaderBottom();
  const { bottom, side } = useEdges();
  const menu = useOrder(menuOf);
  const current = useOrder((s) => s);
  const filled = current.cart.length > 0;
  const order = useKept(current, filled);
  const money = cartMoney(order);
  const view = yourOrderView(menu, order, money);
  const list = useTopWhenRefilled(filled);
  const [failed, setFailed] = useState(false);
  if (failed && current.refused === null) setFailed(false);
  const refused = failed ? order.refused : null;
  const card =
    order.tab?.card ?? order.cards.find((c) => c.id === order.cardId) ?? order.cards[0] ?? null;
  const room = refused ? layout.refusedRoom : 0;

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
        top={headerBottom}
        topFull={theme.layout.headerFade}
        bottomGone={bottom('fadeGone')}
        bottomFull={bottom('fadeFull')}
      >
        <ScrollView
          ref={list}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: layout.top + spread(roomY, layout.room).top,
            paddingHorizontal: theme.layout.screenInset,
            paddingBottom: bottom('end') + room,
            gap: layout.gap,
          }}
        >
          {view.lines.map((line) => (
            <ItemCard
              key={line.item}
              item={line.item}
              picture={line.picture}
              name={line.name}
              nameLines={2}
              price={line.price}
              was={line.was}
              label={line.label}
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
        </ScrollView>
      </EdgeFade>

      {refused ? (
        <RefusedNote
          reason={refused}
          during="order"
          onCards={onCards}
          style={[side, { bottom: bottom('note') }]}
        />
      ) : null}
      <View style={[side, { bottom: bottom('tiles') }]}>
        <OrderTiles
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

function useEdges() {
  const { layout: shared } = useTheme();
  const insets = useSafeAreaInsets();
  const { fromBottom, buttonAboveBar, buttonMin } = layout;
  const shift = Math.max(insets.bottom + buttonAboveBar, buttonMin) - fromBottom.button;
  return {
    bottom: (part: keyof typeof fromBottom) => fromBottom[part] + shift,
    side: { position: 'absolute', left: shared.screenInset, right: shared.screenInset } as const,
  };
}

function useTopWhenRefilled(filled: boolean) {
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const wasFilled = useRef(filled);
  useEffect(() => {
    if (filled && !wasFilled.current) list.current?.scrollTo({ y: 0, animated: false });
    wasFilled.current = filled;
  }, [filled]);
  return list;
}

const styles = StyleSheet.create({
  money: {
    marginTop: layout.moneyTop,
    paddingVertical: layout.money.padY,
    paddingHorizontal: layout.money.padX,
    gap: layout.money.gap,
  },
});
