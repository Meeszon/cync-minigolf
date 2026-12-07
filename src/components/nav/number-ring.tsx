import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** How far the second set of dashes overlaps the first, so a closed ring has no seams. */
const SEAM = 0.5;

/**
 * Optical-centre nudges measured in a browser for Unbounded 500 at 20 only, on digits that still
 * had the trailing tracking (numberNudge puts that half-space back).
 */
const OPTICAL: Readonly<Record<number, readonly [number, number]>> = {
  1: [-0.25, 0],
  2: [-0.25, 0.5],
  3: [-0.5, 0.5],
  4: [-0.5, 0.5],
  5: [0, 0.5],
  6: [0, 0.5],
  7: [-0.25, 1.5],
  8: [-0.25, 0.5],
  9: [-0.25, 0.5],
  10: [-0.75, 0.25],
  11: [-0.25, 0],
  12: [-0.75, 0.25],
  13: [-1, 0.25],
  14: [-0.75, 0.25],
  15: [-0.75, 0.25],
  16: [-1, 0.25],
  17: [-0.25, 0.75],
  18: [-1.25, 0.25],
};

interface NumberRingProps {
  hole: number;
  holes: number;
  started: boolean;
  filled?: boolean;
}

export function numberNudge(n: number, style: TextStyle): { x: number; y: number } {
  const base = centredNumberStyle(style);
  let x = 0;
  let y = 0;
  for (const t of (base.transform ?? []) as { translateX?: number; translateY?: number }[]) {
    x += t.translateX ?? 0;
    y += t.translateY ?? 0;
  }
  const optical = style.fontFamily?.startsWith('Unbounded') ? OPTICAL[n] : undefined;
  if (optical) {
    x += optical[0] - (style.letterSpacing ?? 0) / 2;
    y += optical[1];
  }
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

export const NumberRing = memo(function NumberRing({
  hole,
  holes,
  started,
  filled = false,
}: NumberRingProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { navRing, navRingRadius, navRingStroke } = theme.round;
  const segment = (2 * Math.PI * navRingRadius) / 16;
  const closed = useSharedValue(started ? 1 : 0);
  const at = Math.max(1, Math.min(holes, hole));
  const y = useSharedValue(-(at - 1) * navRing);
  const fill = useSharedValue(filled ? 1 : 0);

  useEffect(() => {
    const { duration, reducedFade, cssEaseOut } = theme.motion;
    fill.set(
      withTiming(filled ? 1 : 0, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : duration.base,
        easing: bezier(cssEaseOut),
      }),
    );
  }, [fill, filled, reduceMotion, theme.motion]);

  useEffect(() => {
    const easing = bezier(theme.motion.easing.out);
    closed.set(
      reduceMotion
        ? started
          ? 1
          : 0
        : withTiming(started ? 1 : 0, { duration: theme.motion.navRing.dashes, easing }),
    );
  }, [closed, reduceMotion, started, theme.motion]);

  useEffect(() => {
    const to = -(at - 1) * navRing;
    const easing = bezier(theme.motion.easing.out);
    y.set(reduceMotion ? to : withTiming(to, { duration: theme.motion.navRing.number, easing }));
  }, [at, navRing, reduceMotion, theme.motion, y]);

  // The dashes grow shut by sliding a second, overlaid set into the gaps: a dash offset animates
  // as a plain number, where a dash array would not.
  const half = segment / 2;
  const fillProps = useAnimatedProps(() => {
    const k = closed.get();
    return { strokeDashoffset: -half * k, strokeOpacity: k > 0 ? 1 : 0 };
  });
  const column = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get() }));

  const numberStyle = useMemo(() => {
    const { transform: _centring, ...style } = centredNumberStyle(theme.text.navNumber);
    return style;
  }, [theme.text.navNumber]);
  const numbers = useMemo(
    () =>
      Array.from({ length: holes }, (_, i) => ({
        n: i + 1,
        nudge: numberNudge(i + 1, theme.text.navNumber),
      })),
    [holes, theme.text.navNumber],
  );
  const box = navRing;
  const renderColumn = (color: string) =>
    numbers.map(({ n, nudge }) => (
      <View key={n} style={[styles.cell, { height: box }]}>
        <Text
          allowFontScaling={false}
          style={[
            numberStyle,
            { color, transform: [{ translateX: nudge.x }, { translateY: nudge.y }] },
          ]}
        >
          {String(n)}
        </Text>
      </View>
    ));
  return (
    <View style={{ width: box, height: box }}>
      <Animated.View
        style={[
          styles.fill,
          { borderRadius: box / 2, backgroundColor: theme.colors.text },
          fillStyle,
        ]}
      />
      <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`} fill="none" style={styles.ring}>
        <Circle
          cx={box / 2}
          cy={box / 2}
          r={navRingRadius}
          stroke={theme.colors.text}
          strokeWidth={navRingStroke}
          strokeDasharray={[half, half]}
          transform={`rotate(-90 ${box / 2} ${box / 2})`}
        />
        <AnimatedCircle
          cx={box / 2}
          cy={box / 2}
          r={navRingRadius}
          stroke={theme.colors.text}
          strokeWidth={navRingStroke}
          strokeDasharray={[half + SEAM, half - SEAM]}
          transform={`rotate(-90 ${box / 2} ${box / 2})`}
          animatedProps={fillProps}
        />
      </Svg>
      <View style={[styles.window, { borderRadius: box / 2 }]}>
        <Animated.View style={column}>{renderColumn(theme.colors.text)}</Animated.View>
        <Animated.View style={[styles.window, fillStyle]}>
          <Animated.View style={column}>{renderColumn(theme.colors.ink)}</Animated.View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    overflow: 'visible',
  },
  window: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
