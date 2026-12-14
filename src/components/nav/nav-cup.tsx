import { memo, useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { Icon } from '../icon';
import { bezier } from '../motion/easing';
import { useTabOpacity } from './nav-motion';

/** Size the nudges were derived at; other sizes scale them. */
const OPTICAL_SIZE = 22;

/**
 * Optical-centre nudges for Unbounded 500 at 22, from the advance-centred number (trailing tracking
 * already made up for): each number's ink centred from the font file, then the walkthrough's
 * browser-measured optical nudges scaled to 22, their vertical part halved as the cup's "7" was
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
    const scale = (style.fontSize ?? OPTICAL_SIZE) / OPTICAL_SIZE;
    x += optical[0] * scale;
    y += optical[1] * scale;
  }
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

interface NavCupProps {
  /** A side tab is open: the glyph and the collar dim; the dish stays. */
  dimmed: boolean;
  /** 0 to 1 while held: the dish deepens, the glyph sinks. */
  pressed: SharedValue<number>;
  children: ReactNode;
}

/** The nav's centre: a soft dish sunk into the ground, seen from above, its glyph in it. */
export function NavCup({ dimmed, pressed, children }: NavCupProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const cup = theme.layout.navCup;
  const glyphFade = useTabOpacity(dimmed ? cup.dimGlyph : 1);
  const collarFade = useTabOpacity(dimmed ? cup.dimCollar : 1);

  const collarStyle = useAnimatedStyle(() => ({ opacity: collarFade.get() }));
  const deepStyle = useAnimatedStyle(() => ({ opacity: pressed.get() }));
  const glyphStyle = useAnimatedStyle(() => {
    const p = pressed.get();
    return {
      opacity: glyphFade.get() * (1 - (1 - cup.pressedGlyph) * p),
      transform: [{ translateY: reduceMotion ? 0 : cup.sink * p }],
    };
  });

  const collarStops = cup.collarStops.map(([radius, opacity]) => [radius / cup.collar, opacity]);
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.layer, collarStyle]}>
        <Disc
          id="cup-collar"
          radius={cup.collar}
          color={theme.colors.text}
          stops={[[0, 0], [collarStops[0][0], 0], ...collarStops]}
        />
      </Animated.View>
      <View pointerEvents="none" style={styles.layer}>
        <Disc
          id="cup-dish"
          radius={cup.dish}
          color={theme.colors.shadow}
          stops={cup.dishStops}
          focusY={cup.dishFocusY}
        />
      </View>
      <Animated.View pointerEvents="none" style={[styles.layer, deepStyle]}>
        <Disc
          id="cup-pressed"
          radius={cup.dish}
          color={theme.colors.shadow}
          stops={cup.pressedStops}
          focusY={cup.pressedFocusY}
        />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.layer, glyphStyle]}>
        {children}
      </Animated.View>
    </>
  );
}

function Disc({
  id,
  radius,
  color,
  stops,
  focusY = 0.5,
}: {
  id: string;
  radius: number;
  color: string;
  stops: readonly (readonly number[])[];
  focusY?: number;
}) {
  const size = useTheme().layout.navCentreSize;
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%" fx="50%" fy={`${focusY * 100}%`}>
          {stops.map(([offset, opacity], i) => (
            <Stop key={i} offset={offset} stopColor={color} stopOpacity={opacity} />
          ))}
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={radius} fill={`url(#${id})`} />
    </Svg>
  );
}

export function CupPlus() {
  const theme = useTheme();
  const { plus, plusStroke } = theme.layout.navCup;
  const box = plus + plusStroke * 2;
  const c = box / 2;
  return (
    <Svg width={box} height={box}>
      <Path
        d={`M${c} ${c - plus / 2}v${plus}M${c - plus / 2} ${c}h${plus}`}
        stroke={theme.colors.text}
        strokeWidth={plusStroke}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CupFlag() {
  const theme = useTheme();
  return <Icon name="flag" size={theme.layout.navCup.flag} color={theme.colors.text} />;
}

/** The hole number, rolling to the next one inside the dish. */
export const CupNumber = memo(function CupNumber({ hole, holes }: { hole: number; holes: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const box = theme.layout.navCup.dish * 2;
  const at = Math.max(1, Math.min(holes, hole));
  const y = useSharedValue(-(at - 1) * box);

  useEffect(() => {
    const to = -(at - 1) * box;
    const easing = bezier(theme.motion.easing.out);
    y.set(reduceMotion ? to : withTiming(to, { duration: theme.motion.navRing.number, easing }));
  }, [at, box, reduceMotion, theme.motion, y]);
  const column = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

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
  return (
    <View style={[styles.window, { width: box, height: box, borderRadius: box / 2 }]}>
      <Animated.View style={column}>
        {numbers.map(({ n, nudge }) => (
          <View key={n} style={[styles.cell, { height: box }]}>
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
              {String(n)}
            </Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  window: {
    overflow: 'hidden',
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
