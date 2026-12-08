import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type DerivedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';
import { gapArcs, gapHalfAngle } from './dial-gap';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Matches Blink's CSS dashed border: under 3 px, dashes 3× the width and gaps 2×. */
function cssDashes(width: number): [number, number] {
  return width >= 3 ? [2 * width, width] : [3 * width, 2 * width];
}

interface DialCircleProps {
  /** `radius` is the outer edge, like a CSS border box. */
  cx: number;
  cy: number;
  radius: number;
  /** Leave out the part within this distance of its top point (round the tee)… */
  gap: number;
  /** …this much of it: 0 closed, 1 the full gap. The ends trim; the dashes stay put. */
  open: DerivedValue<number>;
  hidden?: boolean;
}

/** The dashed line the balls roll along; memoised so it never redraws while the round plays. */
export const DialCircle = memo(function DialCircle({
  cx,
  cy,
  radius,
  gap,
  open,
  hidden = false,
}: DialCircleProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const shown = useSharedValue(hidden ? 0 : 1);
  useEffect(() => {
    const { holeInOne, reducedFade, cssEaseOut } = theme.motion;
    const fade = withTiming(hidden ? 0 : 1, {
      ...evenWhenReduced,
      duration: reduceMotion ? reducedFade : hidden ? holeInOne.dialOut : holeInOne.dialBack,
      easing: bezier(cssEaseOut),
    });
    shown.set(
      hidden && !reduceMotion ? withDelay(holeInOne.dialDelay, fade, ReduceMotion.Never) : fade,
    );
  }, [hidden, reduceMotion, shown, theme.motion]);
  const width = theme.round.dialLineWidth;
  const r = radius - width / 2;
  const size = 2 * radius;
  const dashes = cssDashes(width);
  const period = dashes[0] + dashes[1];
  const half = gapHalfAngle(gap, radius);
  const arcs = useDerivedValue(() => gapArcs(radius, r, half * open.get(), period));
  const headProps = useAnimatedProps(() => ({
    d: arcs.get().head,
    strokeDashoffset: arcs.get().headOffset,
    strokeOpacity: shown.get(),
  }));
  const tailProps = useAnimatedProps(() => ({
    d: arcs.get().tail,
    strokeDashoffset: arcs.get().tailOffset,
    strokeOpacity: shown.get(),
  }));
  return (
    <View
      pointerEvents="none"
      style={[styles.box, { left: cx - radius, top: cy - radius, width: size, height: size }]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
        <AnimatedPath
          stroke={theme.colors.dialLine}
          strokeWidth={width}
          strokeDasharray={dashes}
          animatedProps={headProps}
        />
        <AnimatedPath
          stroke={theme.colors.dialLine}
          strokeWidth={width}
          strokeDasharray={dashes}
          animatedProps={tailProps}
        />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
  },
});
