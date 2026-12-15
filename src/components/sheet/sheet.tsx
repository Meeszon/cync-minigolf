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
  type SharedValue,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { cssGradient } from '../ground';
import { bezier, evenWhenReduced } from '../motion/easing';
import { ThemedText } from '../themed-text';
import { sheetLayout } from './sheet-layout';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  accessibilityLabel: string;
  /** How far the keyboard raises it (`useSheetLift`). */
  lift?: SharedValue<number>;
  children: ReactNode;
}

/** Stays mounted, so it rises on the very next frame. Reduce Motion: it fades instead. */
export function Sheet({ open, onClose, accessibilityLabel, lift, children }: SheetProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { height: screenHeight } = useWindowDimensions();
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
    const raised = lift ? lift.get() * p.get() : 0;
    if (reduceMotion) return { opacity: p.get(), transform: [{ translateY: -raised }] };
    const hidden = cardHeight.get() + sheetLayout.hiddenExtra;
    return {
      opacity: p.get() > 0 ? 1 : 0,
      transform: [{ translateY: (1 - p.get()) * hidden - raised }],
    };
  });
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));

  const onLayout = (event: LayoutChangeEvent) => cardHeight.set(event.nativeEvent.layout.height);

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.overHeader]}
      pointerEvents={open ? 'auto' : 'none'}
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
          accessibilityLabel={copy.common.close}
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
            left: sheetLayout.inset,
            right: sheetLayout.inset,
            bottom: sheetLayout.inset,
            maxHeight: screenHeight - sheetLayout.screenLeft,
            borderRadius: sheetLayout.radius,
            paddingTop: sheetLayout.padTop,
            paddingHorizontal: sheetLayout.padX,
            paddingBottom: sheetLayout.padBottom,
            backgroundImage: cssGradient(theme.gradients.sheet),
            boxShadow: `inset 0 1px 0 ${theme.colors.sheetEdge}, ${sheetLayout.shadow}`,
          },
          cardStyle,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

export function SheetTitle({
  children,
  size = 'small',
}: {
  children: string;
  size?: 'small' | 'large';
}) {
  const large = size === 'large';
  return (
    <ThemedText
      variant={large ? 'sheetHeading' : 'sheetTitle'}
      accessibilityRole="header"
      style={[styles.title, large && { maxWidth: sheetLayout.headingMaxWidth }]}
    >
      {children}
    </ThemedText>
  );
}

/** Running text under a SheetTitle. */
export function SheetLine({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <ThemedText
      variant="body"
      color={theme.colors.textSecondary}
      style={[styles.title, { maxWidth: sheetLayout.lineMaxWidth, marginTop: sheetLayout.lineGap }]}
    >
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  // The header sits over the screen's content; the scrim covers it too.
  overHeader: {
    zIndex: 4,
  },
  card: {
    position: 'absolute',
  },
  title: {
    textAlign: 'center',
    alignSelf: 'center',
  },
});
