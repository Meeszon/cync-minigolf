import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { CentredGlyph } from '../centred-glyph';
import { ThemedText } from '../themed-text';
import { heatTile, scoresColors } from './heat';
import { scoresLayout, type ScoreGridMetrics } from './score-grid-layout';

export interface ScoreCell {
  key: string;
  state: 'empty' | 'skipped' | 'playing' | 'done';
  strokes: number | null;
  label: string | null;
  heat: number | null;
  fixed: boolean;
  capped: boolean;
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
  const copy = useCopy();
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
        cell.capped && styles.capped,
      ]}
    >
      {cell.capped ? <View style={styles.side} /> : null}
      {cell.label !== null ? (
        <CentredGlyph variant={metrics.largeTiles ? 'tileValueLarge' : 'tileValue'} color={color}>
          {cell.label}
        </CentredGlyph>
      ) : null}
      {cell.capped ? (
        <View style={[styles.side, { paddingLeft: scoresLayout.capMarkGap }]}>
          <ThemedText
            variant="capMark"
            color={theme.colors.textSecondary}
            numberOfLines={1}
            allowFontScaling={false}
          >
            {copy.scores.capMark}
          </ThemedText>
        </View>
      ) : null}
      {cell.fixed && (cell.state === 'done' || playing) ? (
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
  capped: {
    flexDirection: 'row',
  },
  side: {
    flex: 1,
    minWidth: 0,
  },
  fixedDot: {
    position: 'absolute',
  },
});
