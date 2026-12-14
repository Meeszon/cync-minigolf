import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';

import { CountUp } from './count-up';
import { statsColors, statsLayout } from './stats-layout';
import type { StatCell } from './stats-view';

/** Rounds · avg vs par · aces, on one baseline. */
export function StatNumbers({ cells }: { cells: readonly StatCell[] }) {
  const { bleed, labelGap } = statsLayout.numbers;
  return (
    <View style={[styles.row, { marginHorizontal: -bleed }]}>
      {cells.map((cell) => (
        <View
          key={cell.key}
          accessible
          accessibilityLabel={cell.accessibilityLabel}
          style={styles.cell}
        >
          <CountUp
            value={cell.value}
            format={cell.format}
            variant={cell.large ? 'statValueLarge' : 'statValue'}
          />
          <ThemedText
            variant="statLabel"
            color={statsColors.label}
            numberOfLines={1}
            style={[styles.label, { marginTop: labelGap }]}
          >
            {cell.label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
