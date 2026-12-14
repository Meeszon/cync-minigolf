import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { CentredGlyph } from '../centred-glyph';
import { heatTile, scoresColors } from './heat';
import { scoresLayout, type ScoreGridMetrics } from './score-grid-layout';

export interface ScoreCell {
  key: string;
  state: 'empty' | 'playing' | 'done';
  strokes: number | null;
  /** What the tile shows: the strokes, or on a done tile with vs par on, '−1', 'E', '+2'. */
  label: string | null;
  /** A done tile's heat, 1 (the brightest) to 5. */
  heat: number | null;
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
    cell.heat === null
      ? null
      : heatTile(cell.heat, scoresColors, theme.colors.ink, theme.colors.text);
  const fill =
    heat?.fill ??
    (playing ? 'transparent' : current ? scoresColors.emptyCurrent : scoresColors.empty);
  const color = heat?.color ?? theme.colors.text;
  return (
    <Animated.View
      style={[
        styles.tile,
        {
          height: metrics.tileHeight,
          borderRadius: metrics.tileRadius,
          backgroundColor: fill,
          transitionProperty: 'backgroundColor',
          transitionDuration: theme.motion.toggle,
          transitionTimingFunction: 'ease-out',
        },
        playing && {
          borderWidth: scoresLayout.tileEdge,
          borderStyle: 'dashed',
          borderColor: theme.colors.text,
        },
      ]}
    >
      {cell.label !== null ? (
        <CentredGlyph variant={metrics.largeTiles ? 'tileValueLarge' : 'tileValue'} color={color}>
          {cell.label}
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
    </Animated.View>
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
