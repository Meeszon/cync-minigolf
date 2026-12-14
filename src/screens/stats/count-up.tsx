import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { statsMotion } from './stats-layout';

export function easeOutQuart(u: number): number {
  return 1 - (1 - u) ** 4;
}

interface CountUpProps {
  value: number;
  format: (value: number) => string;
  variant: TextVariant;
}

/** Counts up from 0 when it mounts, and from the old value to a new one. */
export function CountUp({ value, format, variant }: CountUpProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [text, setText] = useState(() => format(reduceMotion ? value : 0));
  const shown = useRef(reduceMotion ? value : 0);
  const opening = useRef(true);
  const formatRef = useRef(format);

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
    if (reduceMotion || from === value) {
      show(value);
      return;
    }
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now + wait;
      const u = Math.min(1, Math.max(0, (now - start) / length));
      show(u >= 1 ? value : from + (value - from) * easeOutQuart(u));
      if (u < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, value]);

  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      style={[
        theme.text[variant],
        { color: theme.colors.text, fontVariant: ['tabular-nums'], textAlign: 'center' },
      ]}
    >
      {text}
    </Text>
  );
}
