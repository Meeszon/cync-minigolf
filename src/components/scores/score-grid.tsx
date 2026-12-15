import { memo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { formatNumber } from '@/format';
import { useTheme } from '@/theme/theme-provider';

import { BallDot } from '../ball/ball-dot';
import { PressableScale } from '../buttons/pressable-scale';
import { Pill } from '../pill';
import { ThemedText } from '../themed-text';
import { scoresColors } from './heat';
import { scoresLayout, type ScoreGridMetrics } from './score-grid-layout';
import { EdgeMask, MaskedView } from './score-grid-mask';
import { ScoreTile, type ScoreCell } from './score-tile';

export interface ScoreColumn {
  key: string;
  name: string;
  initial: string;
  color: string;
  /** Whoever's turn it is. */
  active: boolean;
  vsPar: string;
  place: string;
  first: boolean;
  /** Still to play the current hole. */
  pending: boolean;
  accessibilityLabel: string;
}

export interface ScoreRow {
  hole: number;
  /** The hole being played. */
  current: boolean;
  /** Not reached yet. */
  later: boolean;
  /** Played or being played, in a round still on: a tap can open it to fix a score. */
  fixable: boolean;
  /** In the columns' order. */
  cells: ScoreCell[];
  accessibilityLabel: string;
  /** Changes whenever anything in the row does, so a row redraws only then. */
  signature: string;
}

interface ScoreGridProps {
  columns: readonly ScoreColumn[];
  rows: readonly ScoreRow[];
  metrics: ScoreGridMetrics;
  accessibilityLabel: string;
  /** A fixable row takes a tap; keep it the same function, or every row redraws. */
  onRowPress?: (hole: number) => void;
  rowHint?: string;
}

export const ScoreGrid = memo(function ScoreGrid({
  columns,
  rows,
  metrics,
  accessibilityLabel,
  onRowPress,
  rowHint,
}: ScoreGridProps) {
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    x.set(event.contentOffset.x);
  });

  // Spans the whole card: heads and totals scroll to its left edge; tiles are masked at the numbers.
  const viewport = scoresLayout.holeColumn + metrics.scrollerWidth;
  const players = (
    <View
      style={{
        width: scoresLayout.holeColumn + metrics.contentWidth,
        paddingRight: scoresLayout.endPad,
      }}
    >
      <Heads columns={columns} metrics={metrics} />
      <View
        style={{
          paddingVertical: scoresLayout.boxPad,
          paddingLeft: scoresLayout.holeColumn,
          gap: metrics.rowGap,
        }}
      >
        {rows.map((row) => (
          <GridRow
            key={row.hole}
            row={row}
            signature={row.signature}
            metrics={metrics}
            x={x}
            onPress={row.fixable ? onRowPress : undefined}
            hint={rowHint}
          />
        ))}
      </View>
      <Totals columns={columns} metrics={metrics} />
    </View>
  );

  const scroller = (
    <Animated.ScrollView
      horizontal
      scrollEnabled={metrics.scrolls}
      onScroll={onScroll}
      scrollEventThrottle={16}
      snapToOffsets={metrics.snapOffsets.length > 0 ? metrics.snapOffsets : undefined}
      showsHorizontalScrollIndicator={false}
      directionalLockEnabled
      style={{ width: viewport }}
    >
      {players}
    </Animated.ScrollView>
  );

  const card = (
    <View accessibilityLabel={accessibilityLabel} style={styles.card}>
      <View
        pointerEvents="none"
        style={[
          styles.box,
          {
            top: scoresLayout.headHeight,
            height: metrics.boxHeight,
            borderRadius: scoresLayout.boxRadius,
            backgroundColor: scoresColors.box,
          },
        ]}
      />
      {metrics.scrolls ? (
        <MaskedView style={{ width: viewport }} maskElement={<EdgeMask x={x} metrics={metrics} />}>
          {scroller}
        </MaskedView>
      ) : (
        scroller
      )}
      <HoleColumn rows={rows} metrics={metrics} x={x} />
    </View>
  );

  if (!metrics.scrollsVertically) return <View style={{ height: metrics.height }}>{card}</View>;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.vertical}>
      {card}
    </ScrollView>
  );
});

const HoleColumn = memo(function HoleColumn({
  rows,
  metrics,
  x,
}: {
  rows: readonly ScoreRow[];
  metrics: ScoreGridMetrics;
  x: SharedValue<number>;
}) {
  const theme = useTheme();
  // This piece of the band joins the tiles' band at rest and fades once they scroll either way
  // (including the bounce past the start).
  const bandFade = scoresLayout.bandFade;
  const band = useAnimatedStyle(() => ({
    opacity: 1 - Math.min(1, Math.abs(x.get()) / bandFade),
  }));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.holeColumn, { width: scoresLayout.holeColumn }]}
    >
      <View style={{ height: scoresLayout.headHeight }} />
      <View
        style={{
          paddingVertical: scoresLayout.boxPad,
          paddingLeft: scoresLayout.boxPad,
          gap: metrics.rowGap,
        }}
      >
        {rows.map((row) => (
          <View
            key={row.hole}
            style={[
              styles.centre,
              {
                height: metrics.rowHeight,
                marginTop: row.hole === metrics.splitBefore ? scoresLayout.splitGap : 0,
              },
            ]}
          >
            {row.current ? (
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    borderTopLeftRadius: scoresLayout.bandRadius,
                    borderBottomLeftRadius: scoresLayout.bandRadius,
                    backgroundColor: scoresColors.band,
                  },
                  band,
                ]}
              />
            ) : null}
            <Pill
              label={formatNumber(row.hole)}
              filled={row.current}
              variant={row.current ? 'gridLabelBold' : 'gridLabel'}
              height={metrics.pillHeight}
              minWidth={metrics.pillWidth}
              color={row.later ? theme.colors.textTertiary : theme.colors.text}
            />
          </View>
        ))}
      </View>
    </View>
  );
});

const Heads = memo(function Heads({
  columns,
  metrics,
}: {
  columns: readonly ScoreColumn[];
  metrics: ScoreGridMetrics;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.line,
        {
          height: scoresLayout.headHeight,
          gap: metrics.columnGap,
          paddingLeft: scoresLayout.holeColumn,
        },
      ]}
    >
      {columns.map((column) => (
        <View
          key={column.key}
          style={[
            styles.head,
            {
              width: metrics.columnWidth,
              paddingTop: scoresLayout.headPadTop,
              gap: scoresLayout.headGap,
            },
          ]}
        >
          <BallDot
            color={column.color}
            size={scoresLayout.headDot}
            initial={column.initial}
            outline={column.active}
          />
          <ThemedText
            variant={column.active ? 'gridLabelBold' : 'gridLabel'}
            numberOfLines={1}
            style={[styles.name, { paddingHorizontal: scoresLayout.namePadX }]}
          >
            {column.name}
          </ThemedText>
        </View>
      ))}
    </View>
  );
});

const GridRow = memo(
  function GridRow({
    row,
    metrics,
    x,
    onPress,
    hint,
  }: {
    row: ScoreRow;
    signature: string;
    metrics: ScoreGridMetrics;
    x: SharedValue<number>;
    onPress?: (hole: number) => void;
    hint?: string;
  }) {
    return (
      <PressableScale
        press="none"
        pressedFill={onPress ? scoresColors.rowPressed : undefined}
        disabled={!onPress}
        onPress={() => onPress?.(row.hole)}
        accessible
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={row.accessibilityLabel}
        accessibilityHint={onPress ? hint : undefined}
        accessibilityState={{ selected: row.current }}
        style={[
          styles.line,
          {
            height: metrics.rowHeight,
            gap: metrics.columnGap,
            borderRadius: scoresLayout.bandRadius,
            marginTop: row.hole === metrics.splitBefore ? scoresLayout.splitGap : 0,
          },
        ]}
      >
        {row.current ? <RowBand x={x} /> : null}
        {row.cells.map((cell) => (
          <View key={cell.key} style={[styles.centre, { width: metrics.columnWidth }]}>
            <ScoreTile cell={cell} current={row.current} metrics={metrics} />
          </View>
        ))}
      </PressableScale>
    );
  },
  (a, b) =>
    a.signature === b.signature &&
    a.x === b.x &&
    a.metrics === b.metrics &&
    a.onPress === b.onPress &&
    a.hint === b.hint,
);

/** Its left end rounds in step with the hole column's piece fading out. */
function RowBand({ x }: { x: SharedValue<number> }) {
  const { bandRadius, bandFade } = scoresLayout;
  const ends = useAnimatedStyle(() => {
    const r = bandRadius * Math.min(1, Math.abs(x.get()) / bandFade);
    return { borderTopLeftRadius: r, borderBottomLeftRadius: r };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderTopRightRadius: bandRadius,
          borderBottomRightRadius: bandRadius,
          backgroundColor: scoresColors.band,
        },
        ends,
      ]}
    />
  );
}

const Totals = memo(function Totals({
  columns,
  metrics,
}: {
  columns: readonly ScoreColumn[];
  metrics: ScoreGridMetrics;
}) {
  const copy = useCopy();
  const theme = useTheme();
  return (
    <View
      style={[
        styles.line,
        {
          marginTop: scoresLayout.totalsGap,
          height: scoresLayout.totalsHeight,
          gap: metrics.columnGap,
          paddingLeft: scoresLayout.holeColumn,
        },
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.totLabel, { width: scoresLayout.holeColumn }]}
      >
        <ThemedText variant="cue" color={theme.colors.textSecondary}>
          {copy.scores.total}
        </ThemedText>
      </View>
      {columns.map((column) => (
        <View
          key={column.key}
          accessible
          accessibilityLabel={column.accessibilityLabel}
          style={[
            styles.total,
            {
              width: metrics.columnWidth,
              gap: scoresLayout.totalsInnerGap,
              opacity: column.pending ? scoresColors.totalsDim : 1,
            },
          ]}
        >
          <ThemedText variant="listValue" style={styles.tabular}>
            {column.vsPar}
          </ThemedText>
          <Pill
            label={column.place}
            filled={column.first}
            variant="cue"
            height={scoresLayout.placeHeight}
            padX={scoresLayout.placePadX}
            color={theme.colors.textSecondary}
          />
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
  },
  vertical: {
    flexGrow: 0,
  },
  box: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  head: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  name: {
    maxWidth: '100%',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  total: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  holeColumn: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  totLabel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
