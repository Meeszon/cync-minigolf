import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import type { BallPose } from '@/components/ball';
import { clamp01, cubicBezierAt, lerp, smoothstep } from '@/components/motion/easing';
import { useTheme } from '@/theme/theme-provider';

/** In seconds after "This is my ball". */
export const RING = {
  tint: 0.16,
  /** Closes from the selection ring onto the ball's outline. */
  close: [0.04, 0.4],
  /** Lets go: fades while breathing out. */
  out: 0.4,
  fade: 0.3,
  end: 0.7,
} as const;

const CLOSE_EASE = [0.3, 0, 0.15, 1] as const;
const BREATHE_EASE = [0.2, 0.7, 0.3, 1] as const;
const FADE_EASE = [0.45, 0, 0.55, 1] as const;

interface ColorRingProps {
  pose: SharedValue<BallPose>;
  /** Seconds since the tap; below 0 there is no ring. */
  t: SharedValue<number>;
  color: string;
}

/** The selection ring turns the logo color and hugs the rising ball. Not under Reduce Motion. */
export function ColorRing({ pose, t, color }: ColorRingProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const gap = 2 * theme.layout.seatRingGap;
  const hug = theme.layout.seatRingHug;
  const white = theme.colors.seatRing;

  const style = useAnimatedStyle(() => {
    const e = t.get();
    if (reduceMotion || e < 0 || e >= RING.end) return { opacity: 0 };
    const p = pose.get();
    const c = cubicBezierAt(
      CLOSE_EASE,
      clamp01((e - RING.close[0]) / (RING.close[1] - RING.close[0])),
    );
    const out = clamp01((e - RING.out) / RING.fade);
    const d = p.size + lerp(gap, hug, c) + 6 * cubicBezierAt(BREATHE_EASE, out);
    return {
      opacity: 1 - cubicBezierAt(FADE_EASE, out),
      width: d,
      height: d,
      borderColor: interpolateColor(smoothstep(0, RING.tint, e), [0, 1], [white, color]),
      transform: [{ translateX: p.x - d / 2 }, { translateY: p.y - p.lift - d / 2 }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        { borderWidth: theme.layout.seatRingWidth, borderRadius: theme.radii.pill },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
