import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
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
  color: string;
  /** The count at the end of the row, e.g. strokes on the hole, or "–". */
  value: string;
  /** The count for VoiceOver. */
  valueLabel: string;
  /** e.g. vs par; null for none. */
  note: string | null;
  /** Done with the hole: the row dims. */
  done: boolean;
  /** Whoever's turn it is. */
  bold: boolean;
  /** A score a phone fixed: a dot left of the note. */
  marked?: boolean;
  /** Takes the note and count's place while the list is `editing`; the name gives way to it. */
  editor?: ReactNode;
}

interface RankListProps {
  title: string;
  /** The heading over the counts, e.g. "Strokes". */
  column: string;
  rows: readonly RankRow[];
  /** The highlighted row, or null for none. */
  active: number | null;
  accessibilityLabel: string;
  /** Each row's `editor` replaces its note and count, and the highlight fades out. */
  editing?: boolean;
  /** Read when `editing` changes: swap without motion (the list is out of sight). */
  editInstant?: boolean;
  /** The rows grow to this while `editing`, so the editors have room. */
  editRowHeight?: number;
}

/** How long the highlight takes to glide `rows` rows. */
function highlightDuration(
  rows: number,
  timing: { base: number; perRow: number; max: number },
): number {
  return Math.min(timing.max, timing.base + timing.perRow * (Math.max(1, rows) - 1));
}

/** The rows never move; a highlight box glides to whoever's turn it is. */
export const RankList = memo(function RankList({
  title,
  column,
  rows,
  active,
  accessibilityLabel,
  editing = false,
  editInstant = false,
  editRowHeight,
}: RankListProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { round } = theme;
  const { rowGap } = round;
  const count = rows.length;

  const rowHeight = editing ? (editRowHeight ?? round.rowHeight) : round.rowHeight;
  const rowH = useSharedValue(rowHeight);
  useEffect(() => {
    if (editInstant || reduceMotion) rowH.set(rowHeight);
    else
      rowH.set(
        withTiming(rowHeight, {
          ...evenWhenReduced,
          duration: theme.motion.holePicker.railIn,
          easing: bezier(theme.motion.easing.out),
        }),
      );
    // `editInstant` is read when the height changes; it starts nothing by itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowHeight]);
  const box = useAnimatedStyle(() => ({
    height: count * rowH.get() + Math.max(0, count - 1) * rowGap,
  }));

  // In rows, so it stays on its row as the rows grow.
  const y = useSharedValue(active ?? 0);
  const shown = useSharedValue(active === null ? 0 : 1);
  const lastActive = useRef(active);

  useEffect(() => {
    const before = lastActive.current;
    lastActive.current = active;
    if (active === null) {
      shown.set(withTiming(0, { ...evenWhenReduced, duration: theme.motion.reducedFade }));
      return;
    }
    const duration = highlightDuration(
      before === null ? 1 : Math.abs(active - before),
      theme.motion.highlight,
    );
    // From no highlight it starts on its row; after that it glides.
    if (before === null || reduceMotion) y.set(active);
    else
      y.set(
        withTiming(active, {
          ...evenWhenReduced,
          duration,
          easing: bezier(theme.motion.easing.sheet),
        }),
      );
    shown.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: reduceMotion ? theme.motion.reducedFade : duration,
        easing: bezier(theme.motion.cssEase),
      }),
    );
  }, [active, reduceMotion, shown, theme.motion, y]);

  const highlight = useAnimatedStyle(() => ({
    height: rowH.get(),
    opacity: shown.get(),
    transform: [{ translateY: y.get() * (rowH.get() + rowGap) }],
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
        <Animated.View style={box}>
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, reading]}>
            <Animated.View
              style={[
                styles.highlight,
                {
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
                height={rowH}
                current={i === active}
                editing={editing}
                editInstant={editInstant}
              />
            ))}
          </View>
        </Animated.View>
      </View>
    </View>
  );
});

type RowProps = Omit<RankRow, 'key'> & {
  height: SharedValue<number>;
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
  height,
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

  const fade = useAnimatedStyle(() => ({ height: height.get(), opacity: opacity.get() }));

  const { fix } = theme;
  // The note and count, and the editor in their place, share one box at the row's right: as wide
  // as whichever shows (the name gives way), each right-aligned, so neither moves as they swap.
  const readingWidth = round.noteWidth - round.rowPad + round.rowInnerGap + round.valueWidth;
  const [editorMeasured, setEditorMeasured] = useState(0);
  const editorWidth = Math.max(
    fix.stepperButton * 2 + fix.stepperValue - fix.stepperPull,
    editorMeasured - fix.stepperPull,
  );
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
            <View onLayout={(e) => setEditorMeasured(Math.ceil(e.nativeEvent.layout.width))}>
              {editor}
            </View>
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
  // The fixed dot sits just left of the right-aligned note (or where it would end).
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
