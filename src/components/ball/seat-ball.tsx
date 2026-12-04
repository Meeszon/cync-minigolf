import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { ThemedText } from '../themed-text';
import type { BallArt } from './ball-art';
import { FlatBall } from './flat-ball';

/** The selection ring opens to this as it goes. */
const RING_OPEN = 1.08;
const RING_EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

interface SeatBallProps {
  /** From useBallArt(), shared by every ball on the screen. Null while it loads. */
  art: BallArt | null;
  /** The print colour (BallColor.print). */
  color: string;
  /** Diameter in points: 80 to 112 on Pick your ball, 40 in rows. */
  size: number;
  /** The width of its column; the label is centred in it. */
  width: number;
  /** Space between the ball and its label. */
  labelGap: number;
  /** Under the ball: its colour, or the name of whoever has it. */
  label: string;
  /** Another phone has this ball: greyed out (35%), its label in 60% white. It still takes a tap. */
  taken?: boolean;
  /** The white selection ring closes round it, and its label turns bold. */
  picked?: boolean;
  /** The ring goes at once instead of fading (a 3D ball takes over the spot). */
  ringInstant?: boolean;
  /** The flat ball itself is hidden (the 3D ball is drawn over this spot instead). */
  ballHidden?: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
}

/**
 * A ball in its seat on Pick your ball (later Return balls), with its label: a `FlatBall` (the
 * same `Ball` at rest, so a 3D ball can land on it without a jump; its small canvas never redraws
 * while the ball is still). Player rows (Your group) hold a `FlatBall` of their own. The selection ring fades in while closing from a touch larger (200 / 300 ms) and
 * leaves quicker than it came (120 ms).
 */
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
      accessibilityState={{ selected: picked, disabled: taken }}
      onPress={onPress}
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
