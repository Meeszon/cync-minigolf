import { memo, useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion/easing';
import { useFadeSwap } from '@/components/motion/use-fade-swap';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { Row } from './rank-row';

export interface RankRow {
  key: string;
  name: string;
  initial: string;
  color: string;
  value: string;
  valueLabel: string;
  note: string | null;
  done: boolean;
  bold: boolean;
  marked?: boolean;
  capped?: boolean;
  editor?: ReactNode;
}

interface RankListProps {
  title: string;
  column: string;
  rows: readonly RankRow[];
  active: number | null;
  accessibilityLabel: string;
  editing?: boolean;
  editInstant?: boolean;
  editRowHeight?: number;
}

function highlightDuration(
  rows: number,
  timing: { base: number; perRow: number; max: number },
): number {
  return Math.min(timing.max, timing.base + timing.perRow * (Math.max(1, rows) - 1));
}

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

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  column: {
    alignItems: 'center',
  },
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
});
