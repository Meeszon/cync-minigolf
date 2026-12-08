import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { CentredGlyph } from '../centred-glyph';
import { heatTile, scoresColors } from './heat';
import { scoresLayout, type ScoreGridMetrics } from './score-grid-layout';

export interface ScoreCell {
  key: string;
  state: 'empty' | 'playing' | 'done';
  strokes: number | null;
  /** A phone fixed this score. */
  fixed: boolean;
}

export function ScoreTile({
  cell,
  current,
  metrics,
}: {
  cell: ScoreCell;
  current: boolean;
  metrics: ScoreGridMetrics;
}) {
  const theme = useTheme();
  const playing = cell.state === 'playing';
  const heat =
    cell.state === 'done' && cell.strokes !== null
      ? heatTile(cell.strokes, scoresColors, theme.colors.ink, theme.colors.text)
      : null;
  const fill =
    heat?.fill ??
    (playing ? 'transparent' : current ? scoresColors.emptyCurrent : scoresColors.empty);
  const color = heat?.color ?? theme.colors.text;
  return (
    <View
      style={[
        styles.tile,
        {
          height: metrics.tileHeight,
          borderRadius: metrics.tileRadius,
          backgroundColor: fill,
        },
        playing && {
          borderWidth: scoresLayout.tileEdge,
          borderStyle: 'dashed',
          borderColor: theme.colors.text,
        },
      ]}
    >
      {cell.strokes !== null && cell.state !== 'empty' ? (
        <CentredGlyph variant={metrics.largeTiles ? 'tileValueLarge' : 'tileValue'} color={color}>
          {String(cell.strokes)}
        </CentredGlyph>
      ) : null}
      {cell.fixed && cell.state !== 'empty' ? (
        <View
          pointerEvents="none"
          style={[
            styles.fixedDot,
            {
              top: scoresLayout.fixedDotInset - (playing ? scoresLayout.tileEdge : 0),
              right: scoresLayout.fixedDotInset - (playing ? scoresLayout.tileEdge : 0),
              width: scoresLayout.fixedDot,
              height: scoresLayout.fixedDot,
              borderRadius: scoresLayout.fixedDot / 2,
              backgroundColor: color,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fixedDot: {
    position: 'absolute',
  },
});
