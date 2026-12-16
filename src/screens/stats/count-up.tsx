import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { capCentreNudge } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { statsLayout, statsMotion } from './stats-layout';

export function easeOutQuart(u: number): number {
  return 1 - (1 - u) ** 4;
}

interface CountUpProps {
  /** Null shows `empty`. */
  value: number | null;
  format: (value: number) => string;
  empty: string;
  variant: TextVariant;
  /** Its width; a wider final value shrinks to fit. */
  room: number;
}

/** Counts up from 0 when it mounts, and from the old value to a new one. */
export function CountUp({ value, format, empty, variant, room }: CountUpProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const target = value ?? 0;
  const [text, setText] = useState(() => format(reduceMotion ? target : 0));
  const shown = useRef(reduceMotion ? target : 0);
  const opening = useRef(true);
  const formatRef = useRef(format);
  const [natural, setNatural] = useState(0);

  useEffect(() => {
    formatRef.current = format;
  }, [format]);

  useEffect(() => {
    const from = shown.current;
    const { delay, duration, tween } = statsMotion.count;
    const wait = opening.current ? delay : 0;
    const length = opening.current ? duration : tween;
    opening.current = false;
    const show = (v: number) => {
      shown.current = v;
      setText(formatRef.current(v));
    };
    if (reduceMotion || from === target) {
      show(target);
      return;
    }
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now + wait;
      const u = Math.min(1, Math.max(0, (now - start) / length));
      show(u >= 1 ? target : from + (target - from) * easeOutQuart(u));
      if (u < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, target]);

  // Fitted to the final value, so the size holds still while the digits count.
  const final = value === null ? empty : format(value);
  const scale = natural > room ? room / natural : 1;
  const nudge = capCentreNudge(theme.text[variant]);
  const style = [
    theme.text[variant],
    styles.value,
    { color: theme.colors.text, paddingHorizontal: statsLayout.numbers.ink },
  ];
  return (
    <View style={[styles.room, { width: room }]}>
      <View style={styles.unbounded}>
        <Text
          allowFontScaling={false}
          style={[style, { transform: [{ translateY: nudge }, { scale }] }]}
        >
          {value === null ? empty : text}
        </Text>
        <View
          pointerEvents="none"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.measure}
        >
          <View style={styles.measureBox}>
            <Text
              allowFontScaling={false}
              onLayout={(event) => setNatural(event.nativeEvent.layout.width)}
              style={style}
            >
              {final}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: {
    alignItems: 'center',
  },
  unbounded: {
    width: 1000,
    alignItems: 'center',
  },
  value: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    transformOrigin: `50% ${statsLayout.numbers.baseline * 100}%`,
  },
  measure: {
    position: 'absolute',
    width: 0,
    height: 0,
    overflow: 'hidden',
  },
  measureBox: {
    width: 1000,
    alignItems: 'flex-start',
  },
});
