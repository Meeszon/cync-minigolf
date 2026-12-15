import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { BallDot } from '@/components/ball/ball-dot';
import { Crown } from '@/components/crown/crown';
import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { Mark, RailLine, RailMore, railStyles } from './rail-parts';
import { statsCopy } from './stats-copy';
import { statsLayout, statsMotion } from './stats-layout';
import type { RailRowView, RailView } from './stats-view';

const L = statsLayout;

interface RankRailProps {
  rows: readonly RailView[];
  empty: string | null;
  /** What it shows (course and period): a change settles the rail in place. */
  shows: string;
}

export function RankRail({ rows, empty, shows }: RankRailProps) {
  const theme = useTheme();
  const settle = useSettle(shows);
  const column = useColumn(rows);
  return (
    <Animated.View
      accessibilityLabel={statsCopy.leaderboard}
      style={[
        styles.card,
        {
          borderRadius: L.rail.radius,
          padding: L.rail.pad,
          gap: L.rail.gap,
          backgroundColor: theme.colors.listBox,
        },
        settle,
      ]}
    >
      {empty ? (
        <View style={[styles.empty, { minHeight: L.row.height }]}>
          <ThemedText
            variant="listName"
            color={theme.colors.textSecondary}
            maxFontSizeMultiplier={L.maxFontScale}
            style={styles.emptyText}
          >
            {empty}
          </ThemedText>
        </View>
      ) : (
        rows.map((row) =>
          row.kind === 'player' ? (
            <RailRow key={row.key} row={row} column={column.width} onPill={column.onPill} />
          ) : (
            <RailMore key={row.key} more={row} column={column.width} />
          ),
        )
      )}
    </Animated.View>
  );
}

/** Opacity and a small rise when what it shows changes; nothing on the first show. */
function useSettle(shows: string) {
  const reduceMotion = useReducedMotion();
  const theme = useTheme();
  const p = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduceMotion) return;
    p.set(0);
    p.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: statsMotion.settle.duration,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [p, shows, reduceMotion, theme.motion]);
  const { from, dim } = statsMotion.settle;
  return useAnimatedStyle(() => ({
    opacity: dim + (1 - dim) * p.get(),
    transform: [{ translateY: (1 - p.get()) * from }],
  }));
}

/** The rail column grows with the widest place pill shown, so every row still lines up. */
function useColumn(rows: readonly RailView[]) {
  const [pills, setPills] = useState<Readonly<Record<string, number>>>({});
  const onPill = useCallback(
    (key: string, width: number) =>
      setPills((was) => (was[key] === width ? was : { ...was, [key]: width })),
    [],
  );
  const widest = rows.reduce(
    (most, row) => (row.kind === 'player' ? Math.max(most, pills[row.key] ?? 0) : most),
    0,
  );
  return { width: Math.max(L.column, Math.ceil(widest) - 2 * L.pill.overhang), onPill };
}

interface RailRowProps {
  row: RailRowView;
  column: number;
  onPill: (key: string, width: number) => void;
}

function RailRow({ row, column, onPill }: RailRowProps) {
  const theme = useTheme();
  const gap = row.mark.kind === 'number' ? L.lineGap : 0;
  return (
    <View
      accessible
      accessibilityLabel={row.accessibilityLabel}
      style={[
        railStyles.row,
        {
          height: L.row.height,
          borderRadius: L.row.radius,
          paddingLeft: L.row.padLeft,
          paddingRight: L.row.padRight,
          gap: L.row.gap,
        },
      ]}
    >
      <View style={[railStyles.column, { width: column }]}>
        <RailLine shown={row.lineAbove} />
        <View style={{ marginVertical: gap }}>
          <Mark mark={row.mark} fill={row.fill} onPillWidth={(width) => onPill(row.key, width)} />
        </View>
        <RailLine shown={row.lineBelow} />
      </View>
      <View>
        <BallDot
          color={row.fill}
          size={L.avatar}
          ring
          ringWidth={L.avatarEdge}
          initial={row.initial}
        />
        {row.crown ? (
          <View
            pointerEvents="none"
            style={[styles.crown, { left: L.crown.left, top: L.crown.top }]}
          >
            <Crown width={L.crown.width} edge={L.crown.edge} />
          </View>
        ) : null}
      </View>
      <View style={styles.name}>
        <ThemedText
          variant="listName"
          numberOfLines={1}
          maxFontSizeMultiplier={L.maxFontScale}
          style={styles.nameText}
        >
          {row.name}
        </ThemedText>
        {row.you ? (
          <ThemedText
            variant="listName"
            numberOfLines={1}
            maxFontSizeMultiplier={L.maxFontScale}
            style={styles.you}
          >
            {/* Non-breaking: the web drops a plain leading space. */}
            {`\u00A0${row.you}`}
          </ThemedText>
        ) : null}
      </View>
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[theme.text.statsScore, styles.score, { color: theme.colors.text }]}
      >
        {row.score}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'visible',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: L.row.padRight,
  },
  emptyText: {
    textAlign: 'center',
  },
  crown: {
    position: 'absolute',
  },
  name: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  nameText: {
    flexShrink: 1,
  },
  you: {
    flexShrink: 0,
  },
  score: {
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
  },
});
