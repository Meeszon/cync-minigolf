import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';

/** Matches Blink's CSS dashed border: under 3 px, dashes 3× the width and gaps 2×. */
function cssDashes(width: number): [number, number] {
  return width >= 3 ? [2 * width, width] : [3 * width, 2 * width];
}

interface DialCircleProps {
  /** `radius` is the outer edge, like a CSS border box. */
  cx: number;
  cy: number;
  radius: number;
  /** Leave out the part within this distance of its top point (round the tee). */
  gap?: number;
  hidden?: boolean;
}

/** The dashed line the balls roll along; memoised so it never redraws while the round plays. */
export const DialCircle = memo(function DialCircle({
  cx,
  cy,
  radius,
  gap = 0,
  hidden = false,
}: DialCircleProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(hidden ? 0 : 1);
  useEffect(() => {
    const { holeInOne, reducedFade, cssEaseOut } = theme.motion;
    shown.set(
      withTiming(hidden ? 0 : 1, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.dialFade,
        easing: bezier(cssEaseOut),
      }),
    );
  }, [hidden, reduceMotion, shown, theme.motion]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const width = theme.round.dialLineWidth;
  const r = radius - width / 2;
  const size = 2 * radius;
  const dashes = cssDashes(width);
  const half = gap > 0 ? 2 * Math.asin(Math.min(1, gap / (2 * radius))) : 0;
  const point = (a: number) => [radius + r * Math.sin(a), radius - r * Math.cos(a)];
  const [x1, y1] = point(half);
  const [x2, y2] = point(2 * Math.PI - half);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.box,
        { left: cx - radius, top: cy - radius, width: size, height: size },
        fadeStyle,
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
        {gap > 0 ? (
          <Path
            d={`M${x1} ${y1} A${r} ${r} 0 1 1 ${x2} ${y2}`}
            stroke={theme.colors.dialLine}
            strokeWidth={width}
            strokeDasharray={dashes}
          />
        ) : (
          <Circle
            cx={radius}
            cy={radius}
            r={r}
            stroke={theme.colors.dialLine}
            strokeWidth={width}
            strokeDasharray={dashes}
          />
        )}
      </Svg>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
  },
});
