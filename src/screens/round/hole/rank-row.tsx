import { memo, useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { BallDot } from '@/components/ball/ball-dot';
import { bezier, evenWhenReduced } from '@/components/motion/easing';
import { FadeSwapView } from '@/components/motion/use-fade-swap';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import type { RankRow } from './rank-list';

const NARROW = 375;

type RowProps = Omit<RankRow, 'key'> & {
  height: SharedValue<number>;
  current: boolean;
  editing: boolean;
  editInstant: boolean;
};

export const Row = memo(function Row({
  name,
  initial,
  color,
  value,
  valueLabel,
  note,
  noteSaid,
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
  const copy = useCopy();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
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
  const { rowPad, rowInnerGap } = width < NARROW ? round.narrow : round;
  const readingWidth = round.noteWidth - rowPad + rowInnerGap + round.valueWidth;
  const editorWidth = fix.stepperButton * 2 + fix.stepperValue - fix.stepperPull;
  const swaps = editor !== undefined;

  return (
    <Animated.View
      // While editing the stepper is the control VoiceOver reaches; the row only groups it.
      accessible={!editing}
      accessibilityLabel={copy.round.row.label(name, valueLabel, noteSaid)}
      aria-selected={current}
      style={[
        styles.row,
        {
          paddingHorizontal: rowPad,
          gap: rowInnerGap,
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
          style={[styles.reading, { gap: rowInnerGap }]}
        >
          <View
            style={[
              styles.note,
              { width: round.noteWidth, marginRight: -rowPad, gap: fix.markGap },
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    flex: 1,
    minWidth: 0,
    textAlign: 'left',
  },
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
