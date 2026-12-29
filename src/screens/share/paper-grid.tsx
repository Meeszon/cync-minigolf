import { StyleSheet, View, type TextStyle } from 'react-native';

import { useCopy } from '@/copy';
import { formatNumber } from '@/format';

import { PaperText } from './paper-text';
import { DashedRule, usePaperText } from './scorecard-paper';
import { SHARE } from './share-layout';
import { rowSum, type ShareTable, type ShareView } from './share-view';

const P = SHARE.paper;

export function PaperGrid({ view, table }: { view: ShareView; table: ShareTable }) {
  const copy = useCopy();
  const text = usePaperText();
  const G = P.grid;
  const big = table.big;
  const size: TextStyle | null = big ? { fontSize: 14, lineHeight: 20 } : null;
  const pad = big ? G.padBig : G.pad;
  const one = big ? G.oneBig : G.one;
  const nameWidth = big ? G.nameBig : G.name;
  return (
    <View style={styles.grid}>
      <View style={[styles.gridRow, { paddingVertical: pad }]}>
        <PaperText style={[text.cell, size, styles.dim, styles.nameCell, { width: nameWidth }]}>
          {copy.share.grid.hole}
        </PaperText>
        {table.holes.map((h) => (
          <PaperText key={h} style={[text.cell, size, styles.dim, styles.cell]}>
            {formatNumber(h)}
          </PaperText>
        ))}
        <PaperText style={[text.cell, size, styles.dim, styles.total, { width: G.total }]}>
          {table.last ? copy.share.grid.total : copy.share.grid.out}
        </PaperText>
      </View>
      <DashedRule />
      {view.rows.map((r) => (
        <View key={r.ball} style={r.you ? { backgroundColor: P.youRow } : null}>
          <View style={[styles.gridRow, { paddingVertical: pad }]}>
            <PaperText
              style={[text.cellName, size, styles.nameCell, { width: nameWidth }]}
              numberOfLines={1}
            >
              {r.name}
            </PaperText>
            {r.cells.slice(table.from, table.from + table.holes.length).map((c, i) => (
              <View key={i} style={styles.cellBox}>
                {c.holeInOne ? (
                  <View style={[styles.one, { width: one, height: one, borderRadius: one / 2 }]}>
                    <PaperText style={[text.cell, size, styles.oneText]}>1</PaperText>
                  </View>
                ) : (
                  // OPEN: Skipped hole on the share grid.
                  <PaperText style={[text.cell, size, styles.tabular]}>
                    {c.strokes === null ? '–' : formatNumber(c.strokes)}
                  </PaperText>
                )}
              </View>
            ))}
            <PaperText
              style={[text.cellTotal, size, styles.total, styles.tabular, { width: G.total }]}
            >
              {formatNumber(rowSum(r, table))}
            </PaperText>
          </View>
          <DashedRule />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    marginTop: P.listTop,
    marginHorizontal: -P.grid.bleed,
  },
  gridRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dim: {
    opacity: 0.7,
  },
  nameCell: {
    paddingLeft: P.grid.bleed,
    textAlign: 'left',
  },
  cell: {
    flex: 1,
    textAlign: 'center',
  },
  total: {
    textAlign: 'center',
  },
  cellBox: {
    flex: 1,
    alignItems: 'center',
  },
  one: {
    backgroundColor: P.mark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oneText: {
    color: '#FFFFFF',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
