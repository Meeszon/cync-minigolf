import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  FadeOut,
  ReduceMotion,
  useReducedMotion,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';
import { motion } from '@/theme/motion';

import { announce } from './announce';
import { bezier, evenWhenReduced } from './motion';
import { ThemedText } from './themed-text';

/** A new note replaces the one showing and restarts its time. VoiceOver reads each note out. */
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
    announce(next);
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

/** `down`: it comes down from above, as a note under the header. */
function toastIn(reduceMotion: boolean, down: boolean) {
  const easing = bezier(motion.easing.out);
  const from = reduceMotion ? 0 : down ? -motion.toast.from : motion.toast.from;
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
  /** From the bottom of the screen; or `top`, from its top, to hang under the header. */
  bottom?: number;
  top?: number;
  style?: StyleProp<ViewStyle>;
}

export function Toast({ message, bottom, top, style }: ToastProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  return (
    <View
      pointerEvents="none"
      style={[
        styles.row,
        { bottom, top, left: theme.layout.screenInset, right: theme.layout.screenInset },
        style,
      ]}
    >
      {message ? (
        <Animated.View
          key={message}
          entering={toastIn(reduceMotion, top !== undefined)}
          exiting={FadeOut.duration(theme.motion.toast.out).reduceMotion(ReduceMotion.Never)}
          style={[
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
  centre: {
    textAlign: 'center',
  },
});
