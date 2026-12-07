import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { ROUND_COPY } from './round-copy';

/** "Place your golf ball in the white circle…": fades out (260 ms) and drops 8 (360 ms). */
export const WaitText = memo(function WaitText({
  waiting,
  top,
}: {
  waiting: boolean;
  top: number;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(waiting ? 1 : 0);
  const drop = useSharedValue(waiting ? 0 : 1);
  useEffect(() => {
    const { start, reducedFade, cssEase, easing } = theme.motion;
    shown.set(
      withTiming(waiting ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : start.textFade,
        easing: bezier(cssEase),
      }),
    );
    if (reduceMotion) drop.set(0);
    else
      drop.set(
        withTiming(waiting ? 0 : 1, {
          ...evenWhenReduced,
          duration: start.textSlide,
          easing: bezier(easing.out),
        }),
      );
  }, [drop, reduceMotion, shown, theme.motion, waiting]);
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: drop.get() * theme.motion.start.textDrop }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!waiting}
      importantForAccessibility={waiting ? 'auto' : 'no-hide-descendants'}
      style={[styles.absolute, styles.label, { top }, style]}
    >
      <ThemedText variant="lead" accessibilityRole="text" style={styles.centre}>
        {ROUND_COPY.wait}
      </ThemedText>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  label: {
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  centre: {
    textAlign: 'center',
  },
});
