import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { bezier, evenWhenReduced } from '@/components/motion';
import { useBottomNavSpace } from '@/components/nav/bottom-nav';
import { ThemedText } from '@/components/themed-text';
import type { CartMoney } from '@/order/cart';
import { useTheme } from '@/theme/theme-provider';

import { menuColors, menuLayout } from './order-menu-layout';
import { pillAmount, pillView } from './order-view';
import { TickingNumber } from './ticking-number';
import { useKept } from './use-kept';

interface OrderPillProps {
  money: CartMoney;
  tabOpen: boolean;
  onPress: () => void;
}

/** Over the menu with something in the order: the way to Your order. */
export function OrderPill({ money, tabOpen, onPress }: OrderPillProps) {
  const theme = useTheme();
  const navSpace = useBottomNavSpace();
  const shown = money.count > 0;
  const order = useKept(shown ? money : null, shown);
  const motion = usePillMotion(shown);
  if (!order) return null;

  const view = pillView(order, tabOpen);
  const { ink, primaryFill, text } = theme.colors;
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.place,
        {
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          bottom: navSpace + menuLayout.nav.pill,
        },
        motion,
      ]}
    >
      <PressableScale
        testID="view-order"
        accessibilityRole="button"
        accessibilityLabel={view.label}
        disabled={!shown}
        onPress={onPress}
        style={[styles.pill, { height: theme.layout.buttonHeight, backgroundColor: primaryFill }]}
      >
        <View style={[styles.count, { backgroundColor: ink }]}>
          <TickingNumber value={order.count} variant="itemCount" color={text} />
        </View>
        <View style={styles.action}>
          <ThemedText variant="buttonSmall" color={ink} numberOfLines={1}>
            {view.action}
          </ThemedText>
        </View>
        <TickingNumber
          value={pillAmount(order)}
          text={view.amount}
          variant="pillAmount"
          color={ink}
        />
      </PressableScale>
    </Animated.View>
  );
}

function usePillMotion(shown: boolean) {
  const { motion } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(shown ? 1 : 0);
  const rise = useSharedValue(shown ? 1 : 0);
  const { from } = motion.orderMenu.pill;

  useEffect(() => {
    const { pill } = motion.orderMenu;
    const to = shown ? 1 : 0;
    const fade = { duration: pill.fade, easing: bezier(motion.cssEaseOut) };
    const move = { duration: pill.rise, easing: bezier(motion.easing.out) };
    opacity.set(withTiming(to, { ...evenWhenReduced, ...fade }));
    rise.set(withTiming(to, { ...evenWhenReduced, ...move }));
  }, [motion, opacity, rise, shown]);

  return useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: reduceMotion ? 0 : (1 - rise.get()) * from }],
  }));
}

const { pill } = menuLayout;

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: pill.gap,
    paddingLeft: pill.padLeft,
    paddingRight: pill.padRight,
    borderRadius: 999,
    boxShadow: menuColors.pillShadow,
  },
  count: {
    minWidth: pill.count,
    height: pill.count,
    paddingHorizontal: pill.countPad,
    borderRadius: pill.count / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    flex: 1,
    alignItems: 'flex-start',
  },
});
