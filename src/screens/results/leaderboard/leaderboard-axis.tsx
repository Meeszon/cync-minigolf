import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useCopy } from '@/copy';

import { RESULTS } from '../results-layout';
import { axisTicks, type BoardLayout, type LeaderboardDesign } from './leaderboard-layout';
import type { LeaderboardView } from './leaderboard-view';

const { axis, axisHeight, axisTop } = RESULTS.board;

interface LeaderboardAxisProps {
  view: LeaderboardView;
  xOf: BoardLayout['xOf'];
  design: LeaderboardDesign;
}

export function LeaderboardAxis({ view, xOf, design }: LeaderboardAxisProps) {
  const words = useCopy().results.leaderboard;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.row}
    >
      {design === 'words' ? (
        <>
          <ThemedText variant="chartAxis" color={axis}>
            {words.worse}
          </ThemedText>
          <ThemedText variant="chartAxis" color={axis}>
            {words.better}
          </ThemedText>
        </>
      ) : (
        axisTicks(view, xOf, words.strokes).map((tick) => (
          <ThemedText
            key={tick.total}
            variant="chartAxis"
            color={axis}
            numberOfLines={1}
            style={[styles.tick, { left: tick.left }]}
          >
            {tick.label}
          </ThemedText>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: axisHeight,
    marginTop: axisTop,
  },
  tick: {
    position: 'absolute',
    top: 0,
    fontVariant: ['tabular-nums'],
  },
});
