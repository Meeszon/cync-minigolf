import { memo, useEffect, useMemo } from 'react';
import { PixelRatio, StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { formatNumber } from '@/format';
import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from '../motion/easing';
import { useNavLayout } from './nav-layout';

/** Size the nudges were derived at; other sizes scale them. */
const OPTICAL_SIZE = 22;

/**
 * Optical-centre nudges for Unbounded 500 at 22, from the advance-centred number (trailing tracking
 * already made up for): each number's ink centred from the font file, then the walkthrough's
 * browser-measured optical nudges scaled to 22, their vertical part halved as the "7" was
 * re-measured (0.5 left, 0.75 down from its ink centre).
 */
const OPTICAL: Readonly<Record<number, readonly [number, number]>> = {
  1: [-0.25, 0],
  2: [-0.25, 0.25],
  3: [-0.5, 0.25],
  4: [-0.5, 0.25],
  5: [0, 0.25],
  6: [0, 0.25],
  7: [-0.25, 0.75],
  8: [-0.25, 0.25],
  9: [-0.25, 0.25],
  10: [-0.75, 0.25],
  11: [-0.25, 0],
  12: [-0.75, 0.25],
  13: [-1.25, 0.25],
  14: [-0.75, 0.25],
  15: [-0.75, 0],
  16: [-1.25, 0.25],
  17: [-0.25, 0.5],
  18: [-1.5, 0.25],
};

function numberNudge(n: number, style: TextStyle): { x: number; y: number } {
  const base = centredNumberStyle(style);
  let x = 0;
  let y = 0;
  for (const t of (base.transform ?? []) as { translateX?: number; translateY?: number }[]) {
    x += t.translateX ?? 0;
    y += t.translateY ?? 0;
  }
  const optical = style.fontFamily?.startsWith('Unbounded') ? OPTICAL[n] : undefined;
  if (optical) {
    const scale = (style.fontSize ?? OPTICAL_SIZE) / OPTICAL_SIZE;
    x += optical[0] * scale;
    y += optical[1] * scale;
  }
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

/** The ring's stroke on whole device pixels: 1.5 is 4.5 px at @3x, which would draw soft. */
export function ringStroke(stroke: number): number {
  return PixelRatio.roundToNearestPixel(stroke);
}

/**
 * The hole number, rolling to the next one inside the ring and clipped by its inner edge. Reduce
 * Motion: a fade.
 */
export const HoleNumber = memo(function HoleNumber({
  hole,
  holes,
}: {
  hole: number;
  holes: number;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { ring, ringStroke: stroke, number } = useNavLayout();
  const edge = ringStroke(stroke);
  const inner = ring - edge * 2;
  const at = Math.max(1, Math.min(holes, hole));
  const y = useSharedValue(-(at - 1) * ring);
  const fade = useSharedValue(1);

  useEffect(() => {
    const to = -(at - 1) * ring;
    if (y.get() === to) return;
    const { easing, cssEaseOut, navRing, reducedFade } = theme.motion;
    if (!reduceMotion) {
      y.set(withTiming(to, { duration: navRing.number, easing: bezier(easing.out) }));
      return;
    }
    const half = { ...evenWhenReduced, duration: reducedFade / 2, easing: bezier(cssEaseOut) };
    fade.set(withSequence(withTiming(0, half), withTiming(1, half)));
    y.set(withDelay(half.duration, withTiming(to, { ...evenWhenReduced, duration: 0 })));
  }, [at, fade, reduceMotion, ring, theme.motion, y]);

  const column = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ translateY: y.get() }],
  }));
  const textStyle = useMemo(
    () => ({ ...theme.text.navNumber, fontSize: number }),
    [number, theme.text.navNumber],
  );
  const numberStyle = useMemo(() => {
    const { transform: _centring, ...style } = centredNumberStyle(textStyle);
    return style;
  }, [textStyle]);
  const numbers = useMemo(
    () =>
      Array.from({ length: holes }, (_, i) => ({
        n: i + 1,
        nudge: numberNudge(i + 1, textStyle),
      })),
    [holes, textStyle],
  );

  return (
    <View style={[styles.window, { width: inner, height: inner, borderRadius: inner / 2 }]}>
      <Animated.View style={[{ marginTop: -edge }, column]}>
        {numbers.map(({ n, nudge }) => (
          <View key={n} style={[styles.cell, { width: inner, height: ring }]}>
            <Text
              allowFontScaling={false}
              style={[
                numberStyle,
                {
                  color: theme.colors.text,
                  transform: [{ translateX: nudge.x }, { translateY: nudge.y }],
                },
              ]}
            >
              {formatNumber(n)}
            </Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  window: {
    overflow: 'hidden',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
