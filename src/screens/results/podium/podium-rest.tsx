import type { ReactNode, RefObject } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { formatNumber } from '@/format';
import { useCopy } from '@/copy';
import { BallDot } from '@/components/ball/ball-dot';
import { ThemedText } from '@/components/themed-text';
import type { BallId, ResultsPlayer } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';
import { restSaid } from './podium-view';

/** The players below the podium; their dots hide while the carry flies them. */
export function PodiumRest({
  rest,
  rowHeight,
  carried,
  listRef,
  onDot,
}: {
  rest: readonly ResultsPlayer[];
  rowHeight: number;
  carried: SharedValue<boolean>;
  listRef: RefObject<HostInstance | null>;
  onDot: (ball: BallId, view: HostInstance | null) => void;
}) {
  const copy = useCopy();
  const theme = useTheme();
  const { podium: P } = RESULTS;
  return (
    <View
      ref={listRef}
      accessibilityLabel={copy.results.podium.rest}
      style={{
        marginTop: P.restTop,
        padding: P.restPad,
        borderRadius: P.listRadius,
        backgroundColor: theme.colors.listBox,
      }}
    >
      {rest.map((p) => (
        <View
          key={p.ball}
          accessible
          accessibilityLabel={restSaid(p)}
          style={[
            styles.restRow,
            { height: rowHeight, gap: P.restGap, paddingHorizontal: P.restRowPad },
          ]}
        >
          <ThemedText variant="status" style={[styles.restNumber, { width: P.restNumber }]}>
            {formatNumber(p.place)}
          </ThemedText>
          <CarriedDot carried={carried} dotRef={(v) => onDot(p.ball, v)}>
            <BallDot color={p.fill} initial={p.initial} size={RESULTS.dot.size} ring />
          </CarriedDot>
          <ThemedText variant="listName" numberOfLines={1} style={styles.restName}>
            {p.name}
          </ThemedText>
          <ThemedText variant="listName" style={styles.tabular}>
            {formatNumber(p.total)}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

function CarriedDot({
  carried,
  dotRef,
  children,
}: {
  carried: SharedValue<boolean>;
  dotRef: (view: HostInstance | null) => void;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({ opacity: carried.get() ? 0 : 1 }));
  return (
    <Animated.View ref={dotRef} style={style}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  restRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  restNumber: {
    textAlign: 'center',
  },
  restName: {
    flex: 1,
    minWidth: 0,
  },
});
