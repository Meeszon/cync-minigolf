import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { View, type ViewStyle } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { useLayerShown } from './layer-shown';

/** The light's width and the way it goes per sweep, in text widths. */
const SHIMMER = { sweep: 2400, dim: 0.62, light: 0.75, travel: 2.5 } as const;

const hexAlpha = (alpha: number) =>
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');

interface ShimmerTextProps {
  children: string;
  variant: TextVariant;
  /** #RRGGBB. */
  color?: string;
}

/**
 * One line of text with a soft light sweeping over it. Reduce Motion: plain text. The web has no
 * mask views, so the dim text and the light are backgrounds clipped to the glyphs.
 */
export function ShimmerText({ children, variant, color }: ShimmerTextProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const tint = color ?? theme.colors.text;
  const [width, setWidth] = useState(0);
  const node = useRef<ComponentRef<typeof View>>(null);
  const sweep = useSharedValue(0);
  const shown = useLayerShown();

  useEffect(() => {
    if (!shown || reduceMotion) return;
    sweep.set(
      withRepeat(
        withTiming(1, { ...evenWhenReduced, duration: SHIMMER.sweep, easing: Easing.linear }),
        -1,
      ),
    );
    return () => cancelAnimation(sweep);
  }, [shown, reduceMotion, sweep]);

  const paint = useCallback(
    (at: number) => {
      const style = (node.current as unknown as HTMLElement | null)?.style;
      style?.setProperty(
        'background-position',
        `${width * (at * SHIMMER.travel - SHIMMER.light)}px 0, 0 0`,
      );
    },
    [width],
  );
  useAnimatedReaction(
    () => sweep.get(),
    (at) => scheduleOnRN(paint, at),
    [paint],
  );

  if (reduceMotion) {
    return (
      <ThemedText variant={variant} color={tint} numberOfLines={1}>
        {children}
      </ThemedText>
    );
  }
  const dim = `${tint}${hexAlpha(SHIMMER.dim)}`;
  const lit = {
    backgroundImage: `linear-gradient(90deg, ${tint}00, ${tint}, ${tint}00), linear-gradient(${dim}, ${dim})`,
    backgroundSize: `${width * SHIMMER.light}px 100%, 100% 100%`,
    backgroundRepeat: 'no-repeat',
    backgroundClip: 'text',
  } as ViewStyle;
  return (
    <View
      ref={node}
      accessible
      accessibilityRole="text"
      accessibilityLabel={children}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={lit}
    >
      <ThemedText variant={variant} color="transparent" numberOfLines={1}>
        {children}
      </ThemedText>
    </View>
  );
}
