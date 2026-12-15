import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { bezier, evenWhenReduced, GlideView, SideGlideView, type Place } from '@/components/motion';
import { HeaderSwap } from '@/components/screen/header-swap';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { menuLayout } from './order-menu-layout';

interface OrderHeaderProps {
  reviewing: boolean;
  /** Your order's scroll; the menu's header holds still. */
  orderY: SharedValue<number>;
  whereLabel: string;
  onHelp: () => void;
  onBack: () => void;
  onWhere: () => void;
}

export function OrderHeader({
  reviewing,
  orderY,
  whereLabel,
  onHelp,
  onBack,
  onWhere,
}: OrderHeaderProps) {
  const copy = useCopy();
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
  const top = useHeaderBottom() - size;
  const follow = useFollowScroll(reviewing, orderY, top);
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.header,
        {
          top,
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          height: size,
        },
        follow,
      ]}
    >
      <HeaderSwap
        swapped={reviewing}
        before={<RoundIconButton icon="mapPin" label={whereLabel} onPress={onWhere} />}
        after={<RoundIconButton icon="back" label={copy.order.header.back} onPress={onBack} />}
      />
      <GlideView k={theme.motion.glide.title} pointerEvents="none" style={styles.titles}>
        <Title place={reviewing ? -1 : 0}>{copy.order.header.menu}</Title>
        <Title place={reviewing ? 0 : 1}>{copy.order.header.yourOrder}</Title>
      </GlideView>
      <RoundIconButton icon="question" label={copy.common.help} onPress={onHelp} />
    </Animated.View>
  );
}

function Title({ place, children }: { place: Place; children: string }) {
  const { motion } = useTheme();
  return (
    <SideGlideView place={place} k={motion.glide.title} style={styles.title}>
      <ThemedText variant="header" numberOfLines={1} accessibilityRole="header">
        {children}
      </ThemedText>
    </SideGlideView>
  );
}

/** On Your order it scrolls away with the list, fading under the status bar; a swap slides it back. */
function useFollowScroll(reviewing: boolean, orderY: SharedValue<number>, top: number) {
  const { layout, motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const layer = useSharedValue(reviewing ? 1 : 0);

  useEffect(() => {
    const to = reviewing ? 1 : 0;
    const duration = motion.orderMenu.header;
    const easing = bezier(motion.easing.out);
    layer.set(reduceMotion ? to : withTiming(to, { ...evenWhenReduced, duration, easing }));
  }, [layer, motion, reduceMotion, reviewing]);

  const gone = menuLayout.headerGone;
  const middle = top + layout.iconButtonSize / 2;
  return useAnimatedStyle(() => {
    const y = Math.min(gone, orderY.get()) * layer.get();
    return {
      opacity: Math.min(1, Math.max(0, (middle - y) / top)),
      transform: [{ translateY: -y }],
    };
  });
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titles: {
    flex: 1,
    alignSelf: 'stretch',
  },
  title: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
