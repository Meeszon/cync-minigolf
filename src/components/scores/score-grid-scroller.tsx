import type { ReactNode } from 'react';
import Animated, { useAnimatedScrollHandler, type SharedValue } from 'react-native-reanimated';

import { SidewaysScroll } from '../motion';
import { scoresLayout, type ScoreGridMetrics } from './score-grid-layout';
import { EdgeMask, MaskedView } from './score-grid-mask';

interface GridScrollerProps {
  metrics: ScoreGridMetrics;
  x: SharedValue<number>;
  children: ReactNode;
}

export function GridScroller({ metrics, x, children }: GridScrollerProps) {
  const onScroll = useAnimatedScrollHandler((event) => {
    x.set(event.contentOffset.x);
  });
  const viewport = scoresLayout.holeColumn + metrics.scrollerWidth;
  const scroller = (
    <Animated.ScrollView
      horizontal
      scrollEnabled={metrics.scrolls}
      onScroll={onScroll}
      scrollEventThrottle={16}
      snapToOffsets={metrics.snapOffsets.length > 0 ? metrics.snapOffsets : undefined}
      showsHorizontalScrollIndicator={false}
      directionalLockEnabled
      style={{ width: viewport }}
    >
      {children}
    </Animated.ScrollView>
  );
  if (!metrics.scrolls) return scroller;
  return (
    <MaskedView style={{ width: viewport }} maskElement={<EdgeMask x={x} metrics={metrics} />}>
      <SidewaysScroll x={x}>{scroller}</SidewaysScroll>
    </MaskedView>
  );
}
