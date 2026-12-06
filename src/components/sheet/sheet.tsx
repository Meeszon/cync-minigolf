import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { cssGradient } from '../ground';
import { bezier, evenWhenReduced } from '../motion/easing';
import { ThemedText } from '../themed-text';

interface SheetProps {
  open: boolean;
  /** Got it, or a tap on the dimmed screen. */
  onClose: () => void;
  /** What the sheet is, for VoiceOver (its title). */
  accessibilityLabel: string;
  children: ReactNode;
}

/**
 * A sheet over the screen (the instruction video on Round not started; later Your group during
 * the round, Save my round, the close warning): a card floating 10 from the edges on the venue's
 * sheet gradient, radius 36, over a 50% black scrim. It rises from below its own height + 60 over
 * 500 ms and goes back down in 340 ms, on the sheet curve; the scrim fades in 400 ms and out
 * 340 ms. Tapping the scrim closes it. It stays mounted, so it rises on the very next frame.
 *
 * Reduce Motion: the card fades instead of rising (200 ms).
 */
export function Sheet({ open, onClose, accessibilityLabel, children }: SheetProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { height: screenHeight } = useWindowDimensions();
  const { sheet } = theme;
  const timing = theme.motion.sheet;
  const p = useSharedValue(0);
  const scrim = useSharedValue(0);
  const cardHeight = useSharedValue(screenHeight);

  useEffect(() => {
    const easing = bezier(theme.motion.easing.sheet);
    const fade = bezier(theme.motion.cssEaseOut);
    const duration = reduceMotion ? theme.motion.reducedFade : open ? timing.in : timing.out;
    p.set(withTiming(open ? 1 : 0, { ...evenWhenReduced, duration, easing }));
    scrim.set(
      withTiming(open ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? theme.motion.reducedFade : open ? timing.scrimIn : timing.scrimOut,
        easing: fade,
      }),
    );
  }, [open, p, reduceMotion, scrim, theme.motion, timing]);

  const cardStyle = useAnimatedStyle(() => {
    if (reduceMotion) return { opacity: p.get(), transform: [{ translateY: 0 }] };
    const hidden = cardHeight.get() + sheet.hiddenExtra;
    return { opacity: p.get() > 0 ? 1 : 0, transform: [{ translateY: (1 - p.get()) * hidden }] };
  });
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));

  const onLayout = (event: LayoutChangeEvent) => cardHeight.set(event.nativeEvent.layout.height);

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={open ? 'auto' : 'none'}
      // Gone for VoiceOver and touches as soon as it is put away.
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.scrim }, scrimStyle]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal={open}
        accessibilityLabel={accessibilityLabel}
        onLayout={onLayout}
        style={[
          styles.card,
          {
            left: sheet.inset,
            right: sheet.inset,
            bottom: sheet.inset,
            borderRadius: sheet.radius,
            paddingTop: sheet.padTop,
            paddingHorizontal: sheet.padX,
            paddingBottom: sheet.padBottom,
            backgroundImage: cssGradient(theme.gradients.sheet),
            boxShadow: `inset 0 1px 0 ${theme.colors.sheetEdge}, ${sheet.shadow}`,
          },
          cardStyle,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

/** A sheet's heading: display 700 14/18 caps, centred. */
export function SheetTitle({ children }: { children: string }) {
  return (
    <ThemedText variant="sheetTitle" accessibilityRole="header" style={styles.title}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
  },
  title: {
    textAlign: 'center',
  },
});
