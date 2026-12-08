import { StyleSheet, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { glideOutY } from '@/components/motion';
import { Pill } from '@/components/pill';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { enterFrom } from './enter-from';
import { FitLine } from './fit-line';
import { ItemPicture } from './item-picture';
import { menuColors, menuLayout } from './order-menu-layout';
import type { StatusTile, StatusView } from './order-view';
import { ShimmerText } from './shimmer-text';

interface OrderStatusProps {
  view: StatusView;
  onOpen: (sheet: StatusTile['opens']) => void;
}

/** The menu's title, or how the order stands. A new status arrives; one already there just shows. */
export function OrderStatus({ view, onOpen }: OrderStatusProps) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { status, tile } = menuLayout;
  const { from, rise, pop, scale, ...delay } = motion.orderMenu.status;
  const riseAt = (ms: number) => enterFrom({ y: from, duration: rise, delay: ms }, reduceMotion);
  return (
    <View style={{ minHeight: status.height, paddingLeft: status.indent }}>
      <LayoutAnimationConfig skipEntering>
        <Animated.View key={view.key} exiting={glideOutY(1, motion.glide.title, reduceMotion)}>
          <View style={{ paddingRight: view.tile ? tile.size + status.tileGap : 0 }}>
            <Animated.View entering={riseAt(delay.title)}>
              <ThemedText
                variant="orderTitle"
                numberOfLines={1}
                adjustsFontSizeToFit
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
              >
                {view.title}
              </ThemedText>
            </Animated.View>
            <Animated.View entering={riseAt(delay.line)} style={{ marginTop: status.lineGap }}>
              <StatusLine view={view} />
            </Animated.View>
          </View>
          {view.tile ? (
            <Animated.View
              entering={enterFrom({ scale, duration: pop, delay: delay.tile }, reduceMotion)}
              style={[styles.tile, { top: tile.top }]}
            >
              <Tile tile={view.tile} onOpen={onOpen} />
            </Animated.View>
          ) : null}
        </Animated.View>
      </LayoutAnimationConfig>
    </View>
  );
}

/** Where it is brought can change under the same title: then only the line comes in anew. */
function StatusLine({ view }: { view: StatusView }) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const { from, duration } = motion.orderMenu.where;
  return (
    <LayoutAnimationConfig skipEntering>
      <Animated.View
        key={view.line}
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${view.shimmer ?? ''}${view.line}`}
        entering={enterFrom({ y: from, duration }, reduceMotion)}
      >
        <FitLine>
          {view.shimmer ? <ShimmerText variant="momentLine">{view.shimmer}</ShimmerText> : null}
          <ThemedText variant="momentLine" color={menuColors.line} numberOfLines={1}>
            {view.line}
          </ThemedText>
        </FitLine>
      </Animated.View>
    </LayoutAnimationConfig>
  );
}

function Tile({ tile, onOpen }: { tile: StatusTile; onOpen: OrderStatusProps['onOpen'] }) {
  const theme = useTheme();
  const { badge } = menuLayout;
  const { size, radius, picture, icon } = menuLayout.tile;
  return (
    <PressableScale
      press="round"
      testID="order-status-tile"
      accessibilityRole="button"
      accessibilityLabel={tile.label}
      onPress={() => onOpen(tile.opens)}
      style={[
        styles.centre,
        { width: size, height: size, borderRadius: radius, backgroundColor: theme.colors.listBox },
      ]}
    >
      {tile.picture ? (
        <>
          <ItemPicture item={tile.picture.item} size={picture} />
          <Pill
            label={String(tile.picture.count)}
            filled
            variant="chartAxisBold"
            height={badge.size}
            minWidth={badge.size}
            padX={badge.padX}
            style={[styles.badge, { top: badge.offset, right: badge.offset }]}
          />
        </>
      ) : (
        <Icon name="receipt" size={icon} color={theme.colors.text} />
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: {
    position: 'absolute',
    right: 0,
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
  },
});
