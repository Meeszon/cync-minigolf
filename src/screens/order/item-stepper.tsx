import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { MOST_OF_ONE } from '@/order/cart';
import { useTheme } from '@/theme/theme-provider';

import { itemCardLayout, menuColors } from './order-menu-layout';
import { TickingNumber } from './ticking-number';

const { button: BUTTON, count: COUNT, icon: ICON } = itemCardLayout.stepper;
const HIT_SLOP = { top: 8, bottom: 8 } as const;

interface ItemStepperProps {
  id: string;
  name: string;
  count: number;
  countLabel: string;
  onAdd: () => void;
  onRemove: () => void;
}

export function ItemStepper({ id, name, count, countLabel, onAdd, onRemove }: ItemStepperProps) {
  const copy = useCopy();
  const theme = useTheme();
  const some = count > 0;
  const full = count >= MOST_OF_ONE;
  const fade = useSharedValue(some ? 1 : 0);

  useEffect(() => {
    const { cssEaseOut, orderMenu } = theme.motion;
    fade.set(
      withTiming(some ? 1 : 0, {
        ...evenWhenReduced,
        duration: orderMenu.stepper.fade,
        easing: bezier(cssEaseOut),
      }),
    );
  }, [fade, some, theme.motion]);

  const white = theme.colors.primaryFill;
  const shown = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const inkPlus = useAnimatedStyle(() => ({ opacity: 1 - fade.get() }));
  const fill = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(fade.get(), [0, 1], [white, menuColors.stepButton]),
  }));

  return (
    <View style={styles.stepper}>
      <Animated.View
        pointerEvents={some ? 'auto' : 'none'}
        accessibilityElementsHidden={!some}
        importantForAccessibility={some ? 'auto' : 'no-hide-descendants'}
        style={[styles.lessAndCount, shown]}
      >
        <PressableScale
          press="round"
          testID={`remove-${id}`}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={copy.order.menu.less(name)}
          disabled={!some}
          onPress={onRemove}
          style={[styles.button, styles.glass]}
        >
          <Icon name="minus" size={ICON} color={theme.colors.text} />
        </PressableScale>
        <View
          accessible
          accessibilityLabel={countLabel}
          accessibilityLiveRegion="polite"
          style={styles.count}
        >
          <TickingNumber value={Math.max(1, count)} variant="orderCount" />
        </View>
      </Animated.View>
      <PressableScale
        press="round"
        testID={`add-${id}`}
        hitSlop={HIT_SLOP}
        accessibilityRole="button"
        accessibilityLabel={copy.order.menu.add(name)}
        accessibilityHint={full ? copy.order.menu.most(MOST_OF_ONE) : undefined}
        disabled={full}
        onPress={onAdd}
        style={[styles.button, full && { opacity: theme.fade.dimmed }]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.round, fill]} />
        <Animated.View style={shown}>
          <Icon name="plus" size={ICON} color={theme.colors.text} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.centre, inkPlus]}>
          <Icon name="plus" size={ICON} color={theme.colors.ink} />
        </Animated.View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: BUTTON * 2 + COUNT,
    height: BUTTON,
  },
  lessAndCount: {
    position: 'absolute',
    left: 0,
    right: BUTTON,
    flexDirection: 'row',
  },
  count: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: {
    borderRadius: BUTTON / 2,
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glass: {
    backgroundColor: menuColors.stepButton,
  },
});
