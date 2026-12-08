import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import { menuColors, menuLayout } from './order-menu-layout';
import { TickingNumber } from './ticking-number';

const { width: WIDTH, button: BUTTON, icon: ICON } = menuLayout.stepper;

interface ItemStepperProps {
  id: string;
  name: string;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
}

/** A white + that slides right and goes clear once there is one, making room for − and the count. */
export function ItemStepper({ id, name, count, onAdd, onRemove }: ItemStepperProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const some = count > 0;
  const fade = useSharedValue(some ? 1 : 0);
  const slide = useSharedValue(some ? 1 : 0);

  useEffect(() => {
    const { cssEaseOut, easing, orderMenu } = theme.motion;
    const to = some ? 1 : 0;
    fade.set(
      withTiming(to, {
        ...evenWhenReduced,
        duration: orderMenu.stepper.fade,
        easing: bezier(cssEaseOut),
      }),
    );
    slide.set(
      reduceMotion
        ? to
        : withTiming(to, {
            ...evenWhenReduced,
            duration: orderMenu.stepper.slide,
            easing: bezier(easing.out),
          }),
    );
  }, [fade, reduceMotion, slide, some, theme.motion]);

  const white = theme.colors.primaryFill;
  const shown = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const whitePlus = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const inkPlus = useAnimatedStyle(() => ({ opacity: 1 - fade.get() }));
  const more = useAnimatedStyle(() => ({
    transform: [{ translateX: slide.get() * (WIDTH - BUTTON) }],
  }));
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
          accessibilityRole="button"
          accessibilityLabel={`One less ${name}`}
          disabled={!some}
          onPress={onRemove}
          style={[styles.button, styles.clear]}
        >
          <Icon name="minus" size={ICON} color={theme.colors.text} />
        </PressableScale>
        <View
          accessible
          accessibilityLabel={`${count} in your order`}
          accessibilityLiveRegion="polite"
          style={styles.count}
        >
          <TickingNumber value={Math.max(1, count)} variant="itemCount" />
        </View>
      </Animated.View>
      <Animated.View style={[styles.more, more]}>
        <PressableScale
          press="round"
          testID={`add-${id}`}
          accessibilityRole="button"
          accessibilityLabel={`Add ${name}`}
          onPress={onAdd}
          style={styles.button}
        >
          <Animated.View style={[StyleSheet.absoluteFill, styles.round, fill]} />
          <Animated.View style={whitePlus}>
            <Icon name="plus" size={ICON} color={theme.colors.text} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.centre, inkPlus]}>
            <Icon name="plus" size={ICON} color={theme.colors.ink} />
          </Animated.View>
        </PressableScale>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    width: WIDTH,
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
  more: {
    position: 'absolute',
    left: 0,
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
  clear: {
    backgroundColor: menuColors.stepButton,
  },
});
