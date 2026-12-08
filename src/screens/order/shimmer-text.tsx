import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { evenWhenReduced } from '@/components/motion';
import { MaskedView } from '@/components/scores/score-grid-mask';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import type { TextVariant } from '@/theme/typography';

import { useLayerShown } from './layer-shown';

/** The light's width and the way it goes per sweep, in text widths. */
const SHIMMER = { sweep: 2400, dim: 0.62, light: 0.75, travel: 2.5 } as const;

interface ShimmerTextProps {
  children: string;
  variant: TextVariant;
  /** #RRGGBB. */
  color?: string;
}

/** One line of text with a soft light sweeping over it. Reduce Motion: plain text. */
export function ShimmerText({ children, variant, color }: ShimmerTextProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const tint = color ?? theme.colors.text;
  const text = (
    <ThemedText variant={variant} color={tint} numberOfLines={1}>
      {children}
    </ThemedText>
  );
  if (reduceMotion) return text;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={children}>
      <View style={styles.unseen}>{text}</View>
      <MaskedView style={StyleSheet.absoluteFill} maskElement={text}>
        <Light tint={tint} />
      </MaskedView>
    </View>
  );
}

function Light({ tint }: { tint: string }) {
  const [width, setWidth] = useState(0);
  const sweep = useSharedValue(0);
  const shown = useLayerShown();

  useEffect(() => {
    if (!shown) return;
    sweep.set(
      withRepeat(
        withTiming(1, { ...evenWhenReduced, duration: SHIMMER.sweep, easing: Easing.linear }),
        -1,
      ),
    );
    return () => cancelAnimation(sweep);
  }, [shown, sweep]);

  const light = useAnimatedStyle(() => ({
    transform: [{ translateX: width * (sweep.get() * SHIMMER.travel - SHIMMER.light) }],
  }));

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: SHIMMER.dim }]} />
      <Animated.View
        style={[
          styles.light,
          {
            width: width * SHIMMER.light,
            backgroundImage: `linear-gradient(90deg, ${tint}00, ${tint}, ${tint}00)`,
          },
          light,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  unseen: {
    opacity: 0,
  },
  light: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
});
