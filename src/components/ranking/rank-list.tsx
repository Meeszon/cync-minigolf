import { memo, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { BallDot } from '../ball/ball-dot';
import { bezier, evenWhenReduced } from '../motion/easing';
import { ThemedText } from '../themed-text';

export interface RankRow {
  /** Stable per player (the ball). */
  key: string;
  name: string;
  initial: string;
  /** The ball's fill colour, for its dot. */
  color: string;
  /** The count at the end of the row, e.g. strokes on the hole, or "–". */
  value: string;
  /** What the count says, for VoiceOver. */
  valueLabel: string;
  /** A note before the count, e.g. vs par; null for none. */
  note: string | null;
  /** Done (with the hole): the row dims to 60%. */
  done: boolean;
  /** The name in bold (whoever's turn it is). */
  bold: boolean;
}

interface RankListProps {
  /** The heading over the names, e.g. "Players". */
  title: string;
  /** The heading over the counts, e.g. "Strokes". */
  column: string;
  rows: readonly RankRow[];
  /** The row the highlight is on, or null for none. */
  active: number | null;
  /** What the list is, for VoiceOver ("Players on hole 3"). */
  accessibilityLabel: string;
}

/** How long the highlight takes to glide `rows` rows: 380 ms, 50 more per extra row, at most 620. */
export function highlightDuration(
  rows: number,
  timing: { base: number; perRow: number; max: number },
): number {
  return Math.min(timing.max, timing.base + timing.perRow * (Math.max(1, rows) - 1));
}

/**
 * A list of players in a box (the In round board's "Players / Strokes"): a row per player with
 * their ball's dot, name, a note and a count. The rows never move; a light box glides to the row
 * whose turn it is (Results' leaderboard and Your group during the round use the rows too).
 * Each row redraws only when its own values change.
 */
export const RankList = memo(function RankList({
  title,
  column,
  rows,
  active,
  accessibilityLabel,
}: RankListProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { round } = theme;
  const step = round.rowHeight + round.rowGap;
  const boxHeight = rows.length * round.rowHeight + Math.max(0, rows.length - 1) * round.rowGap;

  const y = useSharedValue(active === null ? 0 : active * step);
  const shown = useSharedValue(active === null ? 0 : 1);
  const lastActive = useRef(active);

  useEffect(() => {
    const before = lastActive.current;
    lastActive.current = active;
    if (active === null) {
      shown.set(withTiming(0, { ...evenWhenReduced, duration: theme.motion.reducedFade }));
      return;
    }
    const to = active * step;
    const duration = highlightDuration(
      before === null ? 1 : Math.abs(active - before),
      theme.motion.highlight,
    );
    // From no highlight it starts on its row; after that it glides.
    if (before === null || reduceMotion) y.set(to);
    else
      y.set(
        withTiming(to, { ...evenWhenReduced, duration, easing: bezier(theme.motion.easing.sheet) }),
      );
    shown.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: reduceMotion ? theme.motion.reducedFade : duration,
        easing: bezier(theme.motion.cssEase),
      }),
    );
  }, [active, reduceMotion, shown, step, theme.motion, y]);

  const highlight = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: y.get() }],
  }));

  return (
    <View accessibilityLabel={accessibilityLabel} style={{ gap: round.headingGap }}>
      <View style={[styles.heading, { paddingHorizontal: round.headingInset }]}>
        <ThemedText variant="status" color={theme.colors.textSecondary} accessibilityRole="header">
          {title}
        </ThemedText>
        <View
          style={[styles.column, { width: round.valueWidth, paddingRight: round.valuePadRight }]}
        >
          <ThemedText
            variant="status"
            color={theme.colors.textSecondary}
            numberOfLines={1}
            style={styles.columnText}
          >
            {column}
          </ThemedText>
        </View>
      </View>
      <View
        style={{
          backgroundColor: theme.colors.listBox,
          borderRadius: round.boxRadius,
          padding: round.boxPad,
          overflow: 'hidden',
        }}
      >
        <View style={{ height: boxHeight }}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.highlight,
              {
                height: round.rowHeight,
                borderRadius: round.rowRadius,
                backgroundColor: theme.colors.highlight,
              },
              highlight,
            ]}
          />
          <View style={{ gap: round.rowGap }}>
            {rows.map(({ key, ...row }, i) => (
              <Row key={key} {...row} current={i === active} />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
});

type RowProps = Omit<RankRow, 'key'> & { current: boolean };

const Row = memo(function Row({
  name,
  initial,
  color,
  value,
  valueLabel,
  note,
  done,
  bold,
  current,
}: RowProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { round } = theme;
  const dim = theme.roundFade.done;
  const opacity = useSharedValue(done ? dim : 1);

  useEffect(() => {
    opacity.set(
      withTiming(done ? dim : 1, {
        ...evenWhenReduced,
        duration: reduceMotion ? theme.motion.reducedFade : theme.motion.rowFade,
        easing: bezier(theme.motion.cssEase),
      }),
    );
  }, [dim, done, opacity, reduceMotion, theme.motion]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${name}, ${valueLabel}${note ? `, ${note} on this hole` : ''}`}
      accessibilityState={{ selected: current }}
      style={[
        styles.row,
        {
          height: round.rowHeight,
          paddingHorizontal: round.rowPad,
          gap: round.rowInnerGap,
          borderRadius: round.rowRadius,
        },
        fade,
      ]}
    >
      <BallDot color={color} size={round.dot} initial={initial} />
      <ThemedText
        variant={bold ? 'listNameLive' : 'listName'}
        numberOfLines={1}
        style={styles.name}
      >
        {name}
      </ThemedText>
      <View style={[styles.note, { width: round.noteWidth, marginRight: -round.rowPad }]}>
        {note ? (
          <ThemedText variant="listNote" color={theme.colors.textSecondary} style={styles.tabular}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ width: round.valueWidth, alignItems: 'center' }}>
        <ThemedText variant="listValue" style={styles.tabular}>
          {value}
        </ThemedText>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  column: {
    alignItems: 'center',
  },
  // Wider than its column: it centres over the counts and spills over both sides, as on the board.
  columnText: {
    width: 96,
    textAlign: 'center',
  },
  highlight: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  note: {
    alignItems: 'flex-end',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
