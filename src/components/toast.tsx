import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeOut,
  ReduceMotion,
  useReducedMotion,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';
import { motion } from '@/theme/motion';

import { bezier, evenWhenReduced } from './motion';
import { ThemedText } from './themed-text';

/**
 * A short note that comes and goes by itself: shown for 2.6 s, then it fades. A new note replaces
 * the one showing and starts the time again. VoiceOver reads each note out.
 */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setMessage(null);
  }, []);

  const show = useCallback((next: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(next);
    AccessibilityInfo.announceForAccessibility(next);
    timer.current = setTimeout(() => {
      timer.current = null;
      setMessage(null);
    }, motion.toast.hold);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { message, show, hide };
}

/** In: from 8 px below, 280 ms ease-out (reduced: a fade). */
function toastIn(reduceMotion: boolean) {
  const easing = bezier(motion.easing.out);
  const from = reduceMotion ? 0 : motion.toast.from;
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: from }] },
      animations: {
        opacity: withTiming(1, { ...evenWhenReduced, duration: motion.toast.in, easing }),
        transform: [
          { translateY: withTiming(0, { ...evenWhenReduced, duration: motion.toast.in, easing }) },
        ],
      },
    };
  };
}

interface ToastProps {
  message: string | null;
  /** Where its bottom edge sits, from the bottom of the screen. */
  bottom: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * The toast: a card-coloured note, radius 16, 14/20 text, centred near the bottom (just above the
 * primary button), at most 300 px wide.
 */
export function Toast({ message, bottom, style }: ToastProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  return (
    <View
      pointerEvents="none"
      style={[
        styles.row,
        { bottom, left: theme.layout.screenInset, right: theme.layout.screenInset },
        style,
      ]}
    >
      {message ? (
        <Animated.View
          key={message}
          entering={toastIn(reduceMotion)}
          exiting={FadeOut.duration(theme.motion.toast.out).reduceMotion(ReduceMotion.Never)}
          accessibilityRole="alert"
          style={[
            styles.card,
            {
              maxWidth: theme.layout.toastMaxWidth,
              backgroundColor: theme.colors.card,
              borderRadius: theme.radii.md,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.md,
              boxShadow: theme.toastShadow,
            },
          ]}
        >
          <ThemedText variant="bodySmall" style={styles.centre}>
            {message}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    zIndex: 6,
    alignItems: 'center',
  },
  card: {},
  centre: {
    textAlign: 'center',
  },
});
