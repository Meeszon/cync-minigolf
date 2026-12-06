import MaskedViewClass from '@react-native-masked-view/masked-view';
import { memo, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { BallDot } from '../ball/ball-dot';
import { CentredGlyph } from '../centred-glyph';
import { Pill } from '../pill';
import { ThemedText } from '../themed-text';
import { heatTile } from './heat';
import { edgeFades, type ScoreGridMetrics } from './score-grid-layout';

// Its typings predate React 19's class component types.
const MaskedView = MaskedViewClass as unknown as ComponentType<
  ViewProps & { maskElement: ReactElement }
>;

/** A player's column: their head over the holes, their totals under them. */
export interface ScoreColumn {
  /** Stable per player (the ball). */
  key: string;
  name: string;
  initial: string;
  /** The ball's fill colour, for the dot. */
  color: string;
  /** Whoever's turn it is: a ring round the dot, the name in bold. */
  active: boolean;
  /** Vs par so far ("−2", "E", "+1"). */
  vsPar: string;
  /** Their place ("1st"), and whether it is first (a filled pill). */
  place: string;
  first: boolean;
  /** Still to play the current hole: the totals are faded. */
  pending: boolean;
  /** What VoiceOver reads for the column. */
  accessibilityLabel: string;
}

/**
 * One tile: a hole not played yet (empty), the hole being played (a dashed tile with the count so
 * far), or a finished hole (its heat).
 */
export interface ScoreCell {
  key: string;
  state: 'empty' | 'playing' | 'done';
  strokes: number | null;
  /** A phone fixed this score: a small dot in the corner. */
  fixed: boolean;
}

export interface ScoreRow {
  hole: number;
  /** The hole being played: a light band across, its number filled. */
  current: boolean;
  /** Not reached yet: its number faded. */
  later: boolean;
  /** One per column, in the columns' order. */
  cells: ScoreCell[];
  accessibilityLabel: string;
  /** Changes whenever anything in the row does, so a row redraws only then. */
  signature: string;
}

/**
 * What Fix a score (plan step 4.7) puts in a tile instead of the reading tile, e.g. a stepper;
 * return null to keep the tile.
 */
export type RenderScoreCell = (cell: ScoreCell, row: ScoreRow, column: ScoreColumn) => ReactNode;

interface ScoreGridProps {
  columns: readonly ScoreColumn[];
  rows: readonly ScoreRow[];
  metrics: ScoreGridMetrics;
  /** The fixing hook: a tile's content in place of the reading tile. */
  renderCell?: RenderScoreCell;
  accessibilityLabel: string;
}

/**
 * The heat grid (Scores): holes down, players across, fewer strokes a brighter tile. The hole
 * numbers stay put on the left; the players' columns (head, tiles, totals) scroll sideways from 4
 * players (the heads and totals on to the card's left edge, the tiles only up to the numbers), tracking the finger natively, coming to rest on a column, and their edges
 * fade while there is more that way. Rows redraw only when their own values change.
 */
export const ScoreGrid = memo(function ScoreGrid({
  columns,
  rows,
  metrics,
  renderCell,
  accessibilityLabel,
}: ScoreGridProps) {
  const theme = useTheme();
  const layout = theme.scores;
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    x.set(event.contentOffset.x);
  });

  // The scroller spans the whole card: the heads and totals scroll on to the card's left edge,
  // while the tiles start (and are masked) right of the hole numbers, which sit on top.
  const viewport = layout.holeColumn + metrics.scrollerWidth;
  const players = (
    <View style={{ width: layout.holeColumn + metrics.contentWidth, paddingRight: layout.endPad }}>
      <Heads columns={columns} metrics={metrics} />
      <View
        style={{
          paddingVertical: layout.boxPad,
          paddingLeft: layout.holeColumn,
          gap: metrics.rowGap,
        }}
      >
        {rows.map((row) => (
          <GridRow
            key={row.hole}
            row={row}
            signature={row.signature}
            columns={columns}
            metrics={metrics}
            renderCell={renderCell}
            x={x}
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
            top: layout.headHeight,
            height: metrics.boxHeight,
            borderRadius: layout.boxRadius,
            backgroundColor: theme.scoresColors.box,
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

/**
 * The scroller's mask, in three strips: the heads and the totals run to the card's left edge; the
 * tiles stop at the hole numbers (nothing shows under them). Each strip is opaque, its edges fading
 * out as far as there is more that way.
 */
function EdgeMask({ x, metrics }: { x: SharedValue<number>; metrics: ScoreGridMetrics }) {
  const theme = useTheme();
  const layout = theme.scores;
  return (
    <View style={StyleSheet.absoluteFill}>
      <MaskStrip x={x} metrics={metrics} lead={0} height={layout.headHeight} />
      <MaskStrip x={x} metrics={metrics} lead={layout.holeColumn} height={metrics.boxHeight} />
      <MaskStrip x={x} metrics={metrics} lead={0} />
    </View>
  );
}

/** One strip of the mask: clear for `lead` points, then a fading start, solid, a fading end. */
function MaskStrip({
  x,
  metrics,
  lead,
  height,
}: {
  x: SharedValue<number>;
  metrics: ScoreGridMetrics;
  lead: number;
  /** Omitted: the rest of the mask. */
  height?: number;
}) {
  const theme = useTheme();
  const { fadeStart, fadeEnd } = theme.scores;
  const { maxScroll } = metrics;
  const fades = { start: fadeStart, end: fadeEnd };
  // A solid layer over each fading edge: fully there, no fade; gone, the whole fade.
  const startSolid = useAnimatedStyle(() => ({
    opacity: 1 - edgeFades(x.get(), maxScroll, fades).start,
  }));
  const endSolid = useAnimatedStyle(() => ({
    opacity: 1 - edgeFades(x.get(), maxScroll, fades).end,
  }));
  return (
    <View style={[styles.maskRow, height === undefined ? styles.grow : { height }]}>
      <View style={{ width: lead }} />
      <View style={{ width: fadeStart }}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundImage: 'linear-gradient(90deg, transparent, black)' },
          ]}
        />
        <Animated.View style={[StyleSheet.absoluteFill, styles.solid, startSolid]} />
      </View>
      <View style={[styles.solid, styles.grow]} />
      <View style={{ width: fadeEnd }}>
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundImage: 'linear-gradient(90deg, black, transparent)' },
          ]}
        />
        <Animated.View style={[StyleSheet.absoluteFill, styles.solid, endSolid]} />
      </View>
    </View>
  );
}

/** The hole numbers down the left, with the current hole's band starting here. */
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
  const layout = theme.scores;
  // The band's piece here belongs to the band across the tiles: once they scroll away from the
  // start it goes (within the first few points, with the finger), and comes back with them.
  const bandFade = layout.bandFade;
  const band = useAnimatedStyle(() => ({
    // Either way: scrolled on, or pulled past the start in the bounce.
    opacity: 1 - Math.min(1, Math.abs(x.get()) / bandFade),
  }));
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.holeColumn, { width: layout.holeColumn }]}
    >
      <View style={{ height: layout.headHeight }} />
      <View
        style={{
          paddingVertical: layout.boxPad,
          paddingLeft: layout.boxPad,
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
                marginTop: row.hole === metrics.splitBefore ? theme.scores.splitGap : 0,
              },
            ]}
          >
            {row.current ? (
              <Animated.View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    borderTopLeftRadius: layout.bandRadius,
                    borderBottomLeftRadius: layout.bandRadius,
                    backgroundColor: theme.scoresColors.band,
                  },
                  band,
                ]}
              />
            ) : null}
            <Pill
              label={String(row.hole)}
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

/** The players over their columns: the dot (ringed for whoever's turn it is) and the name. */
const Heads = memo(function Heads({
  columns,
  metrics,
}: {
  columns: readonly ScoreColumn[];
  metrics: ScoreGridMetrics;
}) {
  const theme = useTheme();
  const layout = theme.scores;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.line,
        { height: layout.headHeight, gap: metrics.columnGap, paddingLeft: layout.holeColumn },
      ]}
    >
      {columns.map((column) => (
        <View
          key={column.key}
          style={[
            styles.head,
            { width: metrics.columnWidth, paddingTop: layout.headPadTop, gap: layout.headGap },
          ]}
        >
          <BallDot
            color={column.color}
            size={layout.headDot}
            initial={column.initial}
            outline={column.active}
          />
          <ThemedText
            variant={column.active ? 'gridLabelBold' : 'gridLabel'}
            numberOfLines={1}
            style={[styles.name, { paddingHorizontal: layout.namePadX }]}
          >
            {column.name}
          </ThemedText>
        </View>
      ))}
    </View>
  );
});

/** One hole across: a tile per player, the band behind it on the current hole. */
const GridRow = memo(
  function GridRow({
    row,
    columns,
    metrics,
    renderCell,
    x,
  }: {
    row: ScoreRow;
    signature: string;
    columns: readonly ScoreColumn[];
    metrics: ScoreGridMetrics;
    renderCell?: RenderScoreCell;
    x: SharedValue<number>;
  }) {
    const theme = useTheme();
    const layout = theme.scores;
    return (
      <View
        accessible
        accessibilityLabel={row.accessibilityLabel}
        accessibilityState={{ selected: row.current }}
        style={[
          styles.line,
          {
            height: metrics.rowHeight,
            gap: metrics.columnGap,
            marginTop: row.hole === metrics.splitBefore ? layout.splitGap : 0,
          },
        ]}
      >
        {row.current ? <RowBand x={x} /> : null}
        {row.cells.map((cell, i) => {
          const custom = renderCell && columns[i] ? renderCell(cell, row, columns[i]) : null;
          return (
            <View key={cell.key} style={[styles.centre, { width: metrics.columnWidth }]}>
              {custom ?? <Tile cell={cell} current={row.current} metrics={metrics} />}
            </View>
          );
        })}
      </View>
    );
  },
  (a, b) =>
    a.signature === b.signature &&
    a.x === b.x &&
    a.metrics === b.metrics &&
    a.renderCell === b.renderCell &&
    a.columns.length === b.columns.length,
);

/**
 * The current hole's band across the tiles. At rest it joins the piece behind the hole number
 * (square left end, one bar); scrolled either way (or pulled past the start in the bounce) that
 * piece fades and this end rounds like the right one, in step, from the scroll offset.
 */
function RowBand({ x }: { x: SharedValue<number> }) {
  const theme = useTheme();
  const { bandRadius, bandFade } = theme.scores;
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
          backgroundColor: theme.scoresColors.band,
        },
        ends,
      ]}
    />
  );
}

/** A tile: empty, the count so far in a dashed tile, or a finished hole's heat. */
function Tile({
  cell,
  current,
  metrics,
}: {
  cell: ScoreCell;
  current: boolean;
  metrics: ScoreGridMetrics;
}) {
  const theme = useTheme();
  const layout = theme.scores;
  const colors = theme.scoresColors;
  const playing = cell.state === 'playing';
  const heat =
    cell.state === 'done' && cell.strokes !== null
      ? heatTile(cell.strokes, colors, theme.colors.ink, theme.colors.text)
      : null;
  const fill =
    heat?.fill ?? (playing ? 'transparent' : current ? colors.emptyCurrent : colors.empty);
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
          borderWidth: layout.tileEdge,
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
              top: layout.fixedDotInset - (playing ? layout.tileEdge : 0),
              right: layout.fixedDotInset - (playing ? layout.tileEdge : 0),
              width: layout.fixedDot,
              height: layout.fixedDot,
              borderRadius: layout.fixedDot / 2,
              backgroundColor: color,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

/** Each player's vs par so far over their place; faded while they still have the hole to play. */
const Totals = memo(function Totals({
  columns,
  metrics,
}: {
  columns: readonly ScoreColumn[];
  metrics: ScoreGridMetrics;
}) {
  const theme = useTheme();
  const layout = theme.scores;
  return (
    <View
      style={[
        styles.line,
        {
          marginTop: layout.totalsGap,
          height: layout.totalsHeight,
          gap: metrics.columnGap,
          paddingLeft: layout.holeColumn,
        },
      ]}
    >
      {/* "TOT" heads the totals and scrolls with them, like the names above. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.totLabel, { width: layout.holeColumn }]}
      >
        <ThemedText variant="cue" color={theme.colors.textSecondary}>
          Tot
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
              gap: layout.totalsInnerGap,
              opacity: column.pending ? theme.scoresColors.totalsDim : 1,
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
            height={layout.placeHeight}
            padX={layout.placePadX}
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
  tile: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fixedDot: {
    position: 'absolute',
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
  maskRow: {
    flexDirection: 'row',
  },
  solid: {
    backgroundColor: 'black',
  },
  grow: {
    flex: 1,
  },
});
