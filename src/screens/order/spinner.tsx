import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { evenWhenReduced } from '@/components/motion';

const SPINNER = { size: 20, stroke: 2.5, turn: 800 } as const;
const RADIUS = (SPINNER.size - SPINNER.stroke) / 2;
const ROUND = 2 * Math.PI * RADIUS;

/** Turns until it is gone; it keeps turning under Reduce Motion, as the system's does. */
export function Spinner({ color }: { color: string }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    const timing = { ...evenWhenReduced, duration: SPINNER.turn, easing: Easing.linear };
    turn.set(
      withRepeat(withTiming(360, timing), -1, false, undefined, evenWhenReduced.reduceMotion),
    );
    return () => cancelAnimation(turn);
  }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  const centre = SPINNER.size / 2;
  return (
    <Animated.View style={style}>
      <Svg width={SPINNER.size} height={SPINNER.size} fill="none">
        <Circle
          cx={centre}
          cy={centre}
          r={RADIUS}
          stroke={color}
          strokeWidth={SPINNER.stroke}
          strokeDasharray={[ROUND * 0.75, ROUND * 0.25]}
        />
      </Svg>
    </Animated.View>
  );
}
