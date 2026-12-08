import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { bezier, evenWhenReduced, FadeSwapView, GlideView } from '@/components/motion';
import { HeaderSwap } from '@/components/screen/header-swap';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { HELP_BUTTON_LABEL } from '@/components/sheet/help-sheet';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { menuLayout } from './order-menu-layout';
import { SideGlideView } from './side-glide-view';
import type { Place } from './use-side-glide';

interface OrderHeaderProps {
  reviewing: boolean;
  /** Each layer's scroll; the header goes with the one that shows. */
  menuY: SharedValue<number>;
  orderY: SharedValue<number>;
  whereLabel: string;
  onHelp: () => void;
  onBack: () => void;
  onWhere: () => void;
}

export function OrderHeader({
  reviewing,
  menuY,
  orderY,
  whereLabel,
  onHelp,
  onBack,
  onWhere,
}: OrderHeaderProps) {
  const theme = useTheme();
  const size = theme.layout.iconButtonSize;
  const top = useHeaderBottom() - size;
  const follow = useFollowScroll(reviewing, menuY, orderY, top);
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
        before={<RoundIconButton icon="question" label={HELP_BUTTON_LABEL} onPress={onHelp} />}
        after={<RoundIconButton icon="back" label="Back to the menu" onPress={onBack} />}
      />
      <GlideView k={theme.motion.glide.title} pointerEvents="none" style={styles.titles}>
        <Title place={reviewing ? -1 : 0}>Order</Title>
        <Title place={reviewing ? 0 : 1}>Your order</Title>
      </GlideView>
      <FadeSwapView shown={!reviewing}>
        <RoundIconButton icon="mapPin" label={whereLabel} onPress={onWhere} />
      </FadeSwapView>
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

/** Scrolls away with the content, fading under the status bar; a swap slides it to the new scroll. */
function useFollowScroll(
  reviewing: boolean,
  menuY: SharedValue<number>,
  orderY: SharedValue<number>,
  top: number,
) {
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
    const menu = Math.min(gone, menuY.get());
    const order = Math.min(gone, orderY.get());
    const y = menu + (order - menu) * layer.get();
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
