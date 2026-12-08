import MaskedViewClass from '@react-native-masked-view/masked-view';
import type { ComponentType, ReactElement } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { edgeFades, scoresLayout, type ScoreGridMetrics } from './score-grid-layout';

// Its typings predate React 19's class component types.
export const MaskedView = MaskedViewClass as unknown as ComponentType<
  ViewProps & { maskElement: ReactElement }
>;

/** Fades the scrolling columns at the card's edges, and the tiles at the hole numbers. */
export function EdgeMask({ x, metrics }: { x: SharedValue<number>; metrics: ScoreGridMetrics }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <MaskStrip x={x} metrics={metrics} lead={0} height={scoresLayout.headHeight} />
      <MaskStrip
        x={x}
        metrics={metrics}
        lead={scoresLayout.holeColumn}
        height={metrics.boxHeight}
      />
      <MaskStrip x={x} metrics={metrics} lead={0} />
    </View>
  );
}

function MaskStrip({
  x,
  metrics,
  lead,
  height,
}: {
  x: SharedValue<number>;
  metrics: ScoreGridMetrics;
  lead: number;
  height?: number;
}) {
  const { fadeStart, fadeEnd } = scoresLayout;
  const { maxScroll } = metrics;
  const fades = { start: fadeStart, end: fadeEnd };
  // A solid layer over each gradient edge sets how much of the fade shows.
  const startSolid = useAnimatedStyle(() => ({
    opacity: 1 - edgeFades(x.get(), maxScroll, fades).start,
  }));
  const endSolid = useAnimatedStyle(() => ({
    opacity: 1 - edgeFades(x.get(), maxScroll, fades).end,
  }));
  return (
    <View style={[styles.maskRow, height === undefined ? styles.grow : { height }]}>
      <View style={{ width: lead }} />
      <View style={{ width: fadeStart }}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundImage: 'linear-gradient(90deg, transparent, black)' },
          ]}
        />
        <Animated.View style={[StyleSheet.absoluteFill, styles.solid, startSolid]} />
      </View>
      <View style={[styles.solid, styles.grow]} />
      <View style={{ width: fadeEnd }}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundImage: 'linear-gradient(90deg, black, transparent)' },
          ]}
        />
        <Animated.View style={[StyleSheet.absoluteFill, styles.solid, endSolid]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  maskRow: {
    flexDirection: 'row',
  },
  solid: {
    backgroundColor: 'black',
  },
  grow: {
    flex: 1,
  },
});
