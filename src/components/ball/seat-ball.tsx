import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motion } from '@/theme/motion';
import { useTheme } from '@/theme/theme-provider';

import { bezier } from '../motion/easing';
import { ThemedText } from '../themed-text';
import type { BallArt } from './ball-art';
import { FlatBall } from './flat-ball';

const RING_OPEN = 1.08;
const LABEL_SIDE = 4;
const RING_EASE = bezier(motion.arrival.easing);

interface SeatBallProps {
  art: BallArt | null;
  color: string;
  size: number;
  width: number;
  labelGap: number;
  label: string;
  taken?: boolean;
  picked?: boolean;
  ringInstant?: boolean;
  ballHidden?: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
  testID?: string;
}

export function SeatBall({
  art,
  color,
  size,
  width,
  labelGap,
  label,
  taken = false,
  picked = false,
  ringInstant = false,
  ballHidden = false,
  onPress,
  accessibilityLabel,
  testID,
}: SeatBallProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const ring = useSharedValue(picked ? 1 : 0);
  const ringScale = useSharedValue(picked ? 1 : RING_OPEN);
  useEffect(() => {
    if (ringInstant) {
      ring.set(0);
      ringScale.set(RING_OPEN);
      return;
    }
    if (picked) {
      ring.set(withTiming(1, { duration: 200, easing: Easing.ease }));
      ringScale.set(withTiming(1, { duration: reduceMotion ? 0 : 300, easing: RING_EASE }));
    } else {
      ring.set(withTiming(0, { duration: 120, easing: Easing.out(Easing.ease) }));
      ringScale.set(withTiming(RING_OPEN, { duration: reduceMotion ? 0 : 350 }));
    }
  }, [picked, reduceMotion, ring, ringInstant, ringScale]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.get(),
    transform: [{ scale: ringScale.get() }],
  }));

  const ringSize = size + 2 * theme.layout.seatRingGap;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-selected={picked}
      aria-disabled={taken}
      onPress={onPress}
      testID={testID}
      style={[styles.seat, { width, gap: labelGap, opacity: taken ? theme.fade.taken : 1 }]}
    >
      <View style={{ width: size, height: size }}>
        <FlatBall art={art} color={color} size={size} hidden={ballHidden} />
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: ringSize,
              height: ringSize,
              left: -theme.layout.seatRingGap,
              top: -theme.layout.seatRingGap,
              borderRadius: theme.radii.pill,
              borderWidth: theme.layout.seatRingWidth,
              borderColor: theme.colors.seatRing,
            },
            ringStyle,
          ]}
        />
      </View>
      <ThemedText
        variant={picked ? 'seatLabelPicked' : 'seatLabel'}
        color={taken ? theme.colors.textTertiary : theme.colors.text}
        numberOfLines={1}
        style={{ maxWidth: width - 2 * LABEL_SIDE }}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  seat: {
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
  },
});
