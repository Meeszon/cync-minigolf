import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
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
import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { Mark, RailLine, RailMore, railStyles } from './rail-parts';
import { statsLayout, statsMotion } from './stats-layout';
import type { RailRowView, RailView } from './stats-view';

const L = statsLayout;

interface RankRailProps {
  rows: readonly RailView[];
  empty: string | null;
  /** What it shows (course and period): a change settles the rail in place. */
  shows: string;
  /** A stretch was tapped: show the next players from `from`. Leave out for closed stretches. */
  onOpen?: (from: number) => void;
}

export function RankRail({ rows, empty, shows, onOpen }: RankRailProps) {
  const copy = useCopy();
  const theme = useTheme();
  const settle = useSettle(shows);
  const column = useColumn(rows);
  return (
    <Animated.View
      accessibilityLabel={copy.stats.leaderboard}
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
            <Grow key={row.key} fresh={row.fresh}>
              <RailRow row={row} column={column.width} onMark={column.onMark} />
            </Grow>
          ) : (
            <RailMore key={row.key} more={row} column={column.width} onOpen={onOpen} />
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

/** Rows an opened stretch shows grow to their height, pushing the rest down. */
function Grow({ fresh, children }: { fresh: boolean; children: ReactNode }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(fresh ? 0 : 1);
  useEffect(() => {
    p.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: reduceMotion ? theme.motion.reducedFade : statsMotion.grow.duration,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [p, reduceMotion, theme.motion]);
  const style = useAnimatedStyle(() => {
    const t = p.get();
    if (reduceMotion || t === 1) {
      return { opacity: t, height: L.row.height, marginTop: 0, overflow: 'visible' };
    }
    return {
      opacity: t,
      height: t * L.row.height,
      // The gap above it opens with it.
      marginTop: (t - 1) * L.rail.gap,
      overflow: 'hidden',
    };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The rail column grows to the widest place shown (a pill may overhang it), so rows line up. */
function useColumn(rows: readonly RailView[]) {
  const [marks, setMarks] = useState<Readonly<Record<string, number>>>({});
  const onMark = useCallback(
    (key: string, width: number) =>
      setMarks((was) => (was[key] === width ? was : { ...was, [key]: width })),
    [],
  );
  const widest = rows.reduce((most, row) => {
    if (row.kind !== 'player') return most;
    const width = marks[row.key] ?? 0;
    return Math.max(most, row.mark.kind === 'pill' ? width - 2 * L.pill.overhang : width);
  }, 0);
  return { width: Math.max(L.column, Math.ceil(widest)), onMark };
}

interface RailRowProps {
  row: RailRowView;
  column: number;
  onMark: (key: string, width: number) => void;
}

function RailRow({ row, column, onMark }: RailRowProps) {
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
          <Mark mark={row.mark} fill={row.fill} onWidth={(width) => onMark(row.key, width)} />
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
