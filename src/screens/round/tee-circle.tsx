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

import { useTheme } from '@/theme/theme-provider';

import { teeEaseOut } from './tee-gap';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** The flash, as parts of `start.ring`: it holds until `hold`, peaks at `peak`, then fades out. */
const [hold, peak] = [0.55, 0.7];

interface TeeCircleProps {
  x: number;
  y: number;
  /** Smaller with 5 and 6 players. */
  scale: number;
  /** A ball is landing on it: it flashes and goes. */
  landing: boolean;
}

/** The dashed tee circle the first ball rolls onto. */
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
    if (p <= hold) return { strokeOpacity: tee, strokeWidth: teeStroke };
    if (p <= peak) {
      const k = teeEaseOut((p - hold) / (peak - hold));
      return {
        strokeOpacity: tee + (1 - tee) * k,
        strokeWidth: teeStroke + (teeStrokeLanded - teeStroke) * k,
      };
    }
    const k = teeEaseOut((p - peak) / (1 - peak));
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
