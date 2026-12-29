import { StyleSheet, View } from 'react-native';
import Animated, { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { FitLine } from '@/components/fit-line';
import { Icon } from '@/components/icon';
import { enterFrom, EnterView, StillAtFirst } from '@/components/motion';
import { Pill } from '@/components/pill';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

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
        <StillAtFirst>
          {[...left, view].map((shown) => (
            <StatusBody key={shown.key} view={shown} leaving={shown !== view} onOpen={onOpen} />
          ))}
        </StillAtFirst>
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
  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      aria-hidden={leaving}
      style={[{ paddingLeft: status.indent }, leaving && styles.leaving, leave]}
    >
      <View style={{ paddingRight: view.tile ? tile.size + status.tileGap : 0 }}>
        <EnterView y={from} duration={rise} delay={delay.title}>
          <ThemedText
            variant="orderTitle"
            numberOfLines={1}
            adjustsFontSizeToFit
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
          >
            {view.title}
          </ThemedText>
        </EnterView>
        <EnterView
          y={from}
          duration={rise}
          delay={delay.line}
          style={{ marginTop: status.lineGap }}
        >
          <StatusLine view={view} />
        </EnterView>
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
  const { from, duration } = motion.orderMenu.where;
  return (
    <StillAtFirst>
      <EnterView
        key={view.line}
        accessible
        accessibilityRole="text"
        accessibilityLabel={`${view.shimmer ?? ''}${view.line}`}
        y={from}
        duration={duration}
      >
        <FitLine>
          {view.shimmer ? <ShimmerText variant="momentLine">{view.shimmer}</ShimmerText> : null}
          <ThemedText variant="momentLine" color={menuColors.line} numberOfLines={1}>
            {view.line}
          </ThemedText>
        </FitLine>
      </EnterView>
    </StillAtFirst>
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
