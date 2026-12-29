import { StyleSheet, View } from 'react-native';

import { useRound } from '@/round/app-round';

import { DevText, devColors } from './dev-ui';
import { couponCount, nameOf } from './format';
import { liveStrokes } from './turn-controls';
import { useSimulator } from './use-simulator';

export function PanelSummary() {
  const game = useRound((s) => s.game);
  const sim = useSimulator();
  const cells: [string, string][] = [
    ['hole', game?.currentHole != null ? String(game.currentHole) : '–'],
    ['live', game?.activeBall ? `${nameOf(game, game.activeBall)} (${liveStrokes(game)})` : '–'],
    ['status', game?.status ?? 'no round'],
    ['coupons', sim ? couponCount(sim.coupons) : '–'],
    ['auto', sim ? (sim.playing ? `${sim.speed}×` : 'paused') : '–'],
  ];
  return (
    <View style={styles.summary}>
      {cells.map(([label, value]) => (
        <View key={label} style={styles.cell}>
          <DevText size={10} color={devColors.secondary} style={styles.cellLabel}>
            {label}
          </DevText>
          <DevText size={12} mono numberOfLines={1}>
            {value}
          </DevText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: devColors.separator,
  },
  cell: {
    flexShrink: 1,
  },
  cellLabel: {
    textTransform: 'uppercase',
  },
});
