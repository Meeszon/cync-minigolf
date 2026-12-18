import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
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
  done,
  bold,
  marked = false,
  capped = false,
  editor,
  height,
  current,
  editing,
  editInstant,
}: RowProps) {
  const theme = useTheme();
  const copy = useCopy();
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
  const readingWidth = round.noteWidth - round.rowPad + round.rowInnerGap + round.valueWidth;
  const editorWidth = fix.stepperButton * 2 + fix.stepperValue - fix.stepperPull;
  const swaps = editor !== undefined;

  return (
    <Animated.View
      // While editing the stepper is the control VoiceOver reaches; the row only groups it.
      accessible={!editing}
      accessibilityLabel={copy.round.row.label(name, valueLabel, note)}
      aria-selected={current}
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
            {capped ? <View style={styles.side} /> : null}
            <ThemedText variant="listValue" style={styles.tabular}>
              {value}
            </ThemedText>
            {capped ? (
              <View style={[styles.side, { paddingTop: round.capMarkGap }]}>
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
  side: {
    flex: 1,
    alignSelf: 'stretch',
    alignItems: 'center',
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
