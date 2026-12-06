import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { cubicBezier } from '@/components/ball/easing';
import { useTheme } from '@/theme/theme-provider';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** CSS ease-out, applied per keyframe step as a CSS animation does. */
function easeOut(x: number): number {
  'worklet';
  return cubicBezier(0, 0, 0.58, 1, x);
}

interface TeeCircleProps {
  /** The ball spot's centre, in points. */
  x: number;
  y: number;
  /** The ball's scale on the dial (1, or smaller with 5 and 6 players). */
  scale: number;
  /** A ball is landing on it: it flashes and goes (ringLand). */
  landing: boolean;
}

/**
 * The dashed tee circle the first ball rolls onto (Round not started): r 70 in a 144 box, 2.5 px
 * white at 50%, dashes 4.62 / 6.38 with round caps. As the ball lands it holds, flares to full
 * white and 4 px at 70% of 1226 ms, and fades out by the end (ease-out per step).
 */
export const TeeCircle = memo(function TeeCircle({ x, y, scale, landing }: TeeCircleProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { ball, teeRadius, teeStroke, teeStrokeLanded, teeDash } = theme.round;
  const t = useSharedValue(0);

  useEffect(() => {
    if (!landing) {
      t.set(0);
      return;
    }
    t.set(
      reduceMotion
        ? 1
        : withTiming(1, { duration: theme.motion.start.ring, easing: Easing.linear }),
    );
  }, [landing, reduceMotion, t, theme.motion.start.ring]);

  const tee = theme.roundFade.tee;
  const animatedProps = useAnimatedProps(() => {
    const p = t.get();
    // 0–55%: as it is. 55–70%: to full white, 4 px. 70–100%: fades out.
    if (p <= 0.55) return { strokeOpacity: tee, strokeWidth: teeStroke };
    if (p <= 0.7) {
      const k = easeOut((p - 0.55) / 0.15);
      return {
        strokeOpacity: tee + (1 - tee) * k,
        strokeWidth: teeStroke + (teeStrokeLanded - teeStroke) * k,
      };
    }
    const k = easeOut((p - 0.7) / 0.3);
    return { strokeOpacity: 1 - k, strokeWidth: teeStrokeLanded };
  });

  const size = ball * scale;
  return (
    <View
      pointerEvents="none"
      style={[styles.box, { left: x - size / 2, top: y - size / 2, width: size, height: size }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${ball} ${ball}`} fill="none">
        <AnimatedCircle
          cx={ball / 2}
          cy={ball / 2}
          r={teeRadius}
          stroke={theme.colors.text}
          strokeLinecap="round"
          strokeDasharray={teeDash}
          animatedProps={animatedProps}
        />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    overflow: 'visible',
  },
});
