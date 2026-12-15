import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useCopy } from '@/copy';

import { CountUp } from './count-up';
import { statsColors, statsLayout } from './stats-layout';
import type { StatCell } from './stats-view';

interface StatNumbersProps {
  cells: readonly StatCell[];
  /** The content's width. */
  width: number;
}

/** Rounds · avg vs par · aces, on one baseline. */
export function StatNumbers({ cells, width }: StatNumbersProps) {
  const copy = useCopy();
  const { bleed, labelGap, gutter } = statsLayout.numbers;
  const room = (width + 2 * bleed) / cells.length - gutter;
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
            empty={copy.stats.noAverage}
            variant={cell.large ? 'statValueLarge' : 'statValue'}
            room={room}
          />
          <ThemedText
            variant="statLabel"
            color={statsColors.label}
            numberOfLines={1}
            maxFontSizeMultiplier={statsLayout.maxFontScale}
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
