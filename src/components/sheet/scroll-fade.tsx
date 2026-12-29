import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { fades } from '../edge-fade';
import { MaskedView } from '../scores/score-grid-mask';
import { scrollEdges } from './scroll-edges';
import { sheetPartsLayout } from './sheet-layout';

interface ScrollFadeProps {
  y: SharedValue<number>;
  most: SharedValue<number>;
  children: ReactNode;
}

export function ScrollFade({ y, most, children }: ScrollFadeProps) {
  const topSolid = useAnimatedStyle(() => ({
    opacity: 1 - scrollEdges(y.get(), most.get()).top,
  }));
  const bottomSolid = useAnimatedStyle(() => ({
    opacity: 1 - scrollEdges(y.get(), most.get()).bottom,
  }));
  return (
    <MaskedView
      style={styles.shrinks}
      maskElement={
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={styles.edge}>
            <View style={[StyleSheet.absoluteFill, fades.in]} />
            <Animated.View style={[StyleSheet.absoluteFill, styles.solid, topSolid]} />
          </View>
          <View style={[styles.whole, styles.solid]} />
          <View style={styles.edge}>
            <View style={[StyleSheet.absoluteFill, fades.out]} />
            <Animated.View style={[StyleSheet.absoluteFill, styles.solid, bottomSolid]} />
          </View>
        </View>
      }
    >
      {children}
    </MaskedView>
  );
}

const styles = StyleSheet.create({
  shrinks: {
    flexShrink: 1,
  },
  edge: {
    height: sheetPartsLayout.scrollFade,
  },
  whole: {
    flex: 1,
  },
  solid: {
    backgroundColor: 'black',
  },
});
