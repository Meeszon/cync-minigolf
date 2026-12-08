import { useLayoutEffect, useMemo, useRef } from 'react';
import { Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

const TICK = { duration: 180, from: 4, dim: 0.35 } as const;

interface TickingNumberProps {
  value: number;
  /** What it says, when not the bare number. */
  text?: string;
  variant: TextVariant;
  color?: string;
}

/** Ticks up or down when its value changes. Its digits centre in a centring view. */
export function TickingNumber({ value, text, variant, color }: TickingNumberProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const number = useMemo(() => centredNumberStyle(theme.text[variant]), [theme, variant]);
  const p = useSharedValue(1);
  const from = useSharedValue(0);
  const last = useRef(value);

  useLayoutEffect(() => {
    if (value === last.current) return;
    from.set(reduceMotion ? 0 : value > last.current ? TICK.from : -TICK.from);
    last.current = value;
    p.set(0);
    p.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: TICK.duration,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [from, p, reduceMotion, theme.motion, value]);

  const style = useAnimatedStyle(() => ({
    opacity: TICK.dim + (1 - TICK.dim) * p.get(),
    transform: [{ translateY: (1 - p.get()) * from.get() }],
  }));

  return (
    <Animated.View style={style}>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[number, { color: color ?? theme.colors.text }]}
      >
        {text ?? String(value)}
      </Text>
    </Animated.View>
  );
}
