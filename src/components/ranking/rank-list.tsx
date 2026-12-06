import { memo, useEffect, useRef, type ReactNode } from 'react';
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
import { FadeSwapView, useFadeSwap } from '../motion/use-fade-swap';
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
  /** A score a phone fixed: a small dot left of the note (vs par). */
  marked?: boolean;
  /** What takes the note and count's place while the list is `editing` (Fix a score's stepper). */
  editor?: ReactNode;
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
  /**
   * Fix a score: each row's `editor` takes the place of its note and count, and the highlight
   * goes; both cross-fade (out 200 ms, in 280 ms from 60, `useFadeSwap`).
   */
  editing?: boolean;
  /** Read when `editing` changes: swap without motion (the list is out of sight). */
  editInstant?: boolean;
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
  editing = false,
  editInstant = false,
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
  // While editing nobody is to putt here: the highlight fades with the counts.
  const reading = useFadeSwap(!editing, { instant: editInstant });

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
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, reading]}>
            <Animated.View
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
          </Animated.View>
          <View style={{ gap: round.rowGap }}>
            {rows.map(({ key, ...row }, i) => (
              <Row
                key={key}
                {...row}
                current={i === active}
                editing={editing}
                editInstant={editInstant}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
});

type RowProps = Omit<RankRow, 'key'> & {
  current: boolean;
  editing: boolean;
  editInstant: boolean;
};

const Row = memo(function Row({
  name,
  initial,
  color,
  value,
  valueLabel,
  note,
  done,
  bold,
  marked = false,
  editor,
  current,
  editing,
  editInstant,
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

  const { fix } = theme;
  // The note and count, and the editor in their place, share one box at the row's right: as wide
  // as whichever shows (the name gives way), each right-aligned, so neither moves as they swap.
  const readingWidth = round.noteWidth - round.rowPad + round.rowInnerGap + round.valueWidth;
  const editorWidth = fix.stepperButton * 2 + fix.stepperValue - fix.stepperPull;
  const swaps = editor !== undefined;

  return (
    <Animated.View
      // While editing the stepper is the control VoiceOver reaches; the row only groups it.
      accessible={!editing}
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
      <View style={[styles.trailing, { width: swaps && editing ? editorWidth : readingWidth }]}>
        <FadeSwapView
          shown={!(swaps && editing)}
          instant={editInstant}
          style={[styles.reading, { gap: round.rowInnerGap }]}
        >
          <View
            style={[
              styles.note,
              { width: round.noteWidth, marginRight: -round.rowPad, gap: fix.markGap },
            ]}
          >
            <View
              pointerEvents="none"
              style={{
                width: fix.dot,
                height: fix.dot,
                borderRadius: fix.dot / 2,
                backgroundColor: theme.colors.text,
                opacity: marked ? fix.markOpacity : 0,
              }}
            />
            {note ? (
              <ThemedText
                variant="listNote"
                color={theme.colors.textSecondary}
                style={styles.tabular}
              >
                {note}
              </ThemedText>
            ) : null}
          </View>
          <View style={[styles.value, { width: round.valueWidth }]}>
            <ThemedText variant="listValue" style={styles.tabular}>
              {value}
            </ThemedText>
          </View>
        </FadeSwapView>
        {swaps ? (
          <FadeSwapView
            shown={editing}
            late
            instant={editInstant}
            style={[styles.editor, { right: -fix.stepperPull }]}
          >
            {editor}
          </FadeSwapView>
        ) : null}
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
  // The fixed dot sits just left of the vs par (or where it would end), the note right-aligned.
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  trailing: {
    alignSelf: 'stretch',
  },
  reading: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  value: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editor: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
