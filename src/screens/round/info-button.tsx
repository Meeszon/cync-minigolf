import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { useTheme } from '@/theme/theme-provider';

import { ROUND_COPY } from './round-copy';

/** The (i) in the tee circle: brings the instruction video back. */
export const InfoButton = memo(function InfoButton({
  shown,
  x,
  y,
  onPress,
}: {
  shown: boolean;
  x: number;
  y: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { info, easing, cssEaseOut, reducedFade } = theme.motion;
  const opacity = useSharedValue(0);
  const lift = useSharedValue(0);
  useEffect(() => {
    if (shown) {
      opacity.set(
        withDelay(
          reduceMotion ? 0 : info.delay,
          withTiming(1, {
            ...evenWhenReduced,
            duration: reduceMotion ? reducedFade : info.fade,
            easing: bezier(cssEaseOut),
          }),
        ),
      );
      lift.set(
        reduceMotion
          ? 1
          : withDelay(
              info.delay,
              withTiming(1, {
                ...evenWhenReduced,
                duration: info.slide,
                easing: bezier(easing.sheet),
              }),
            ),
      );
    } else {
      opacity.set(
        withTiming(0, { ...evenWhenReduced, duration: info.out, easing: bezier(cssEaseOut) }),
      );
      lift.set(
        reduceMotion
          ? 1
          : withTiming(0, { ...evenWhenReduced, duration: info.out, easing: bezier(cssEaseOut) }),
      );
    }
  }, [cssEaseOut, easing.sheet, info, lift, opacity, reduceMotion, reducedFade, shown]);
  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [
      { translateY: (1 - lift.get()) * info.from },
      { scale: info.scale + (1 - info.scale) * lift.get() },
    ],
  }));
  const size = theme.round.infoButton;
  return (
    <Animated.View
      pointerEvents={shown ? 'auto' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, { left: x - size / 2, top: y - size / 2 }, style]}
    >
      <PressableScale
        press="round"
        accessibilityRole="button"
        accessibilityLabel={ROUND_COPY.info}
        onPress={onPress}
        style={[styles.info, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <Icon name="info" size={theme.round.infoIcon} color={theme.colors.text} />
      </PressableScale>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  info: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
