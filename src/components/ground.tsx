import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig, ReduceMotion } from 'react-native-reanimated';

import type { Gradient } from '@/venue/types';
import { motion } from '@/theme/motion';
import { useTheme } from '@/theme/theme-provider';

import { bezier } from './motion';

export function cssGradient({ colors, positions }: Gradient): string {
  const stops = colors.map((color, i) => `${color} ${Math.round(positions[i] * 1000) / 10}%`);
  return `linear-gradient(180deg, ${stops.join(', ')})`;
}

/**
 * A native gradient, not Skia: it draws in the screen's first frame, where a canvas lags behind.
 * A new ground (the round moving to another course) fades in over the one before.
 */
export function Ground() {
  const { gradients } = useTheme();
  const image = cssGradient(gradients.ground);
  const [shown, setShown] = useState(image);
  const [under, setUnder] = useState<string | null>(null);
  if (image !== shown) {
    setShown(image);
    setUnder(shown);
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {under ? <View style={[StyleSheet.absoluteFill, { backgroundImage: under }]} /> : null}
      <LayoutAnimationConfig skipEntering>
        <Animated.View
          key={image}
          style={[StyleSheet.absoluteFill, { backgroundImage: image }]}
          entering={FadeIn.duration(motion.ground)
            .easing(bezier(motion.cssEase))
            .reduceMotion(ReduceMotion.Never)}
        />
      </LayoutAnimationConfig>
    </View>
  );
}
