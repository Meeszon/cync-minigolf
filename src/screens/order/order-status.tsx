import { StyleSheet, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { enterFrom } from '@/components/motion';
import { Pill } from '@/components/pill';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { FitLine } from './fit-line';
import { ItemPicture } from './item-picture';
import { menuColors, menuLayout } from './order-menu-layout';
import type { StatusTile, StatusView } from './order-view';
import { ShimmerText } from './shimmer-text';
import { useLeaveStyle, useLeaving } from './use-leaving';

interface OrderStatusProps {
  view: StatusView;
  onOpen: (sheet: StatusTile['opens']) => void;
}

export function OrderStatus({ view, onOpen }: OrderStatusProps) {
  const left = useLeaving(view);
  return (
    <View style={{ minHeight: menuLayout.status.height }}>
      <LayoutAnimationConfig skipEntering>
        {left.map((old) => (
          <StatusBody key={old.key} view={old} leaving onOpen={onOpen} />
        ))}
        <StatusBody key={view.key} view={view} leaving={false} onOpen={onOpen} />
      </LayoutAnimationConfig>
    </View>
  );
}

interface StatusBodyProps extends OrderStatusProps {
  leaving: boolean;
}

function StatusBody({ view, leaving, onOpen }: StatusBodyProps) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const leave = useLeaveStyle(leaving);
  const { status, tile } = menuLayout;
  const { from, rise, pop, scale, ...delay } = motion.orderMenu.status;
  const riseAt = (ms: number) => enterFrom({ y: from, duration: rise, delay: ms }, reduceMotion);
  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      aria-hidden={leaving}
      style={[{ paddingLeft: status.indent }, leaving && styles.leaving, leave]}
    >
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
  );
}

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
          <ItemPicture picture={tile.picture.key} size={picture} />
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
  leaving: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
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
