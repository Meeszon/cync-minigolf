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
 * Each number nudged to its optical centre (the walkthrough's NB_OPTICAL, measured in Unbounded
 * 500 at 20: halfway between its outline box and its ink; the top-heavy 7 sits 1.5 lower). They
 * were measured in a browser, on digits centred in their line box with the −0.5 tracking still
 * after the last digit, and fit Unbounded's shapes only (CYNC and PAR).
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
  /** The hole being played (1 before the round starts). */
  hole: number;
  /** How many holes the course has: the numbers the ring can roll to. */
  holes: number;
  /** Dashed before the round starts; a solid ring once it is on. */
  started: boolean;
  /** Filled white with the number in the venue ink (on Scores). */
  filled?: boolean;
}

/**
 * Where a number sits, from the middle of its cell: the digits' ink on the centre in the face's own
 * line box (centredNumberStyle), plus the walkthrough's optical nudge where it was measured
 * (Unbounded). The nudge is given against the browser's digits, which kept the space the tracking
 * adds after the last one, so that half-space goes back on.
 */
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

/**
 * The nav's centre on the round's screens (Number, chosen 19 Nov): a 50 px ring of 2 px white with
 * the hole number in it. Before the round it is dashed like the tee circle (16 dashes, half dash,
 * half gap); once the round is on the dashes grow shut (420 ms). The numbers sit in a column that
 * rolls up 50 a hole when the hole changes (460 ms). On Scores it fills white and the number turns
 * the venue ink (280 ms ease-out; a white and an ink column cross-fade, rolling as one).
 */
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

  // The dashes growing shut: a second set of dashes, laid over the first and slid forward into
  // the gaps, draws exactly the walkthrough's dash-array change (dash h + k·h, gap h − k·h). An
  // offset animates as a plain number; it overlaps the first set by a hair so no seams show.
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
