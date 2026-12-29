import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { formatNumber } from '@/format';
import { Crown } from '@/components/crown/crown';
import { crownHeight } from '@/components/crown/crown-shape';
import { ThemedText } from '@/components/themed-text';

import { RESULTS } from '../results-layout';
import { RACE, axisLabelAt, type RaceFrame, type RaceGeometry, type RaceHeads } from './race-plan';

const SMALL_CROWN = { width: 18, edge: 3 };

export function AxisLabel({
  q,
  g,
  frame,
  top,
}: {
  q: number;
  g: RaceGeometry;
  frame: SharedValue<RaceFrame>;
  top: number;
}) {
  const box = 30;
  const regular = useAnimatedStyle(() => {
    const a = axisLabelAt(g, frame.get(), q);
    return {
      opacity: a.shown && !a.current ? 1 : 0,
      transform: [{ translateX: a.x - box / 2 }],
    };
  });
  const bold = useAnimatedStyle(() => {
    const a = axisLabelAt(g, frame.get(), q);
    return {
      opacity: a.shown && a.current ? 1 : 0,
      transform: [{ translateX: a.x - box / 2 }],
    };
  });
  return (
    <>
      <Animated.View style={[styles.xLabel, { top, width: box }, regular]}>
        <ThemedText
          allowFontScaling={false}
          variant="chartAxis"
          color={RESULTS.race.axis}
          style={styles.centre}
        >
          {formatNumber(q)}
        </ThemedText>
      </Animated.View>
      <Animated.View style={[styles.xLabel, { top, width: box }, bold]}>
        <ThemedText allowFontScaling={false} variant="chartAxisBold" style={styles.centre}>
          {formatNumber(q)}
        </ThemedText>
      </Animated.View>
    </>
  );
}

export function RaceTotal({
  index,
  heads,
  frame,
  label,
}: {
  index: number;
  heads: SharedValue<RaceHeads>;
  frame: SharedValue<RaceFrame>;
  label: string;
}) {
  const style = useAnimatedStyle(() => {
    const h = heads.get();
    return {
      opacity: frame.get().played >= 0.5 ? 1 : 0,
      transform: [
        { translateX: h.x + RACE.headRadius + RACE.totalGap },
        { translateY: h.y[index] - 8 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.total, style]}>
      <ThemedText allowFontScaling={false} variant="chartValue" style={styles.tabular}>
        {label}
      </ThemedText>
    </Animated.View>
  );
}

export function RaceHead({
  index,
  heads,
  carried,
  children,
}: {
  index: number;
  heads: SharedValue<RaceHeads>;
  carried: SharedValue<boolean>;
  children: ReactNode;
}) {
  const half = RESULTS.dot.size / 2;
  const style = useAnimatedStyle(() => {
    const h = heads.get();
    return {
      opacity: carried.get() ? 0 : 1,
      transform: [{ translateX: h.x - half }, { translateY: h.y[index] - half }],
    };
  });
  return <Animated.View style={[styles.head, style]}>{children}</Animated.View>;
}

export function RaceCrown({
  heads,
  frame,
}: {
  heads: SharedValue<RaceHeads>;
  frame: SharedValue<RaceFrame>;
}) {
  const height = crownHeight(SMALL_CROWN.width);
  const style = useAnimatedStyle(() => {
    const h = heads.get();
    return {
      opacity: frame.get().played >= 0.999 ? 1 : 0,
      transform: [
        { translateX: h.x - SMALL_CROWN.width / 2 },
        { translateY: h.crownY - height / 2 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.head, style]}>
      <Crown width={SMALL_CROWN.width} edge={SMALL_CROWN.edge} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centre: {
    textAlign: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  xLabel: {
    position: 'absolute',
    left: 0,
  },
  total: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  head: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
