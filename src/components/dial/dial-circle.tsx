import { memo, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type DerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';
import { gapArcs, gapHalfAngle } from './dial-gap';

const AnimatedPath = Animated.createAnimatedComponent(Path);

function cssDashes(width: number): [number, number] {
  return width >= 3 ? [2 * width, width] : [3 * width, 2 * width];
}

interface DialCircleProps {
  cx: number;
  cy: number;
  radius: number;
  gap: number;
  open: DerivedValue<number>;
  hidden?: boolean;
  strength?: SharedValue<number>;
}

export const DialCircle = memo(function DialCircle({
  cx,
  cy,
  radius,
  gap,
  open,
  hidden = false,
  strength,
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
  const strengthStyle = useAnimatedStyle(() => ({ opacity: strength ? strength.get() : 1 }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.box,
        { left: cx - radius, top: cy - radius, width: size, height: size },
        strengthStyle,
      ]}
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
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
  },
});
