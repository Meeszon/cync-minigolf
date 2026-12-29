import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useCopy } from '@/copy';

import { RESULTS } from '../results-layout';

const { axis, axisHeight, axisTop } = RESULTS.board;

export function LeaderboardAxis() {
  const words = useCopy().results.leaderboard;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.row}
    >
      <ThemedText variant="chartAxis" color={axis} allowFontScaling={false}>
        {words.worse}
      </ThemedText>
      <ThemedText variant="chartAxis" color={axis} allowFontScaling={false}>
        {words.better}
      </ThemedText>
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
});
