import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useCopy } from '@/copy';
import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import { motion } from '@/theme/motion';

function labelIn(delay: number, duration: number, from: number) {
  const easing = bezier(motion.cssEaseOut);
  return (_values: EntryAnimationsValues) => {
    'worklet';
    return {
      initialValues: { opacity: 0, transform: [{ translateY: from }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, { duration, easing })),
        transform: [{ translateY: withDelay(delay, withTiming(0, { duration, easing })) }],
      },
    };
  };
}

function labelOut(delay: number, duration: number, lift: number) {
  const easing = bezier(motion.cssEaseOut);
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: {
        opacity: withDelay(delay, withTiming(0, { duration, easing })),
        transform: [{ translateY: withDelay(delay, withTiming(-lift, { duration, easing })) }],
      },
    };
  };
}

/**
 * Who's up under the live spot: the name, with "Place your ball" under it while the app waits for
 * that ball on the tee. Before the round, "Who's first?" in the name's place. Shown at once if the
 * screen came in with it.
 */
export const LiveLabel = memo(function LiveLabel({
  name,
  live,
  onTee,
  waiting,
  top,
  landing,
  makingRoom,
  momentsPassed,
}: {
  name: string | null;
  live: string | null;
  onTee: boolean;
  /** The round waits for its first ball. */
  waiting: boolean;
  top: number;
  landing: boolean;
  makingRoom: boolean;
  /** The label comes in again after each moment, even for the same player. */
  momentsPassed: number;
}) {
  const theme = useTheme();
  const copy = useCopy();
  const reduceMotion = useReducedMotion();
  const { turnLabel, start, labelSwap, dial } = theme.motion;
  // Under one name the line only goes as that ball rolls onto the tee: on its landing.
  const swapAt = reduceMotion ? 0 : dial.travel - labelSwap.gap;
  const awayStyle = useMakingRoomStyle(makingRoom);
  const [turns, setTurns] = useState({ live, count: live ? 1 : 0 });
  if (turns.live !== live) setTurns({ live, count: turns.count + (live ? 1 : 0) });
  const [mountedShowing] = useState(waiting || live !== null);
  const entering =
    landing && turns.count <= 1
      ? labelIn(start.label, start.labelDuration, turnLabel.from)
      : labelIn(turnLabel.delay, turnLabel.duration, turnLabel.from);
  // Gone before the next name starts in, so two names never show at once. "Who's first?" stays
  // while the first ball rolls in, and goes as long before its name as a turn's name would.
  const exiting = labelOut(
    waiting && !reduceMotion ? start.label - turnLabel.delay : 0,
    turnLabel.out,
    reduceMotion ? 0 : turnLabel.lift,
  );
  if (!waiting && (!live || name === null)) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.absolute,
        styles.label,
        { top, paddingHorizontal: theme.layout.screenInset },
        awayStyle,
      ]}
      accessible={waiting}
      accessibilityRole={waiting ? 'text' : undefined}
      accessibilityLabel={waiting ? copy.round.firstLabel : undefined}
      importantForAccessibility={waiting ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!waiting}
    >
      <LayoutAnimationConfig skipEntering={mountedShowing && momentsPassed === 0}>
        <Animated.View
          key={waiting ? 'first' : `${live}:${momentsPassed}`}
          entering={entering}
          exiting={exiting}
          style={styles.labelInner}
        >
          <ThemedText variant="title" numberOfLines={1} style={styles.centre}>
            {waiting ? copy.round.first : name}
          </ThemedText>
          {waiting ? (
            <ThemedText
              variant="body"
              color={theme.colors.textSecondary}
              style={[styles.centre, { marginTop: theme.round.labelCueGap }]}
            >
              {copy.round.firstCue}
            </ThemedText>
          ) : (
            <TeeAsk shown={!onTee} gap={theme.round.labelCueGap} delay={swapAt} />
          )}
        </Animated.View>
      </LayoutAnimationConfig>
    </Animated.View>
  );
});

/** Its line keeps its room, so the name stays put as it fades in and out `delay` on. */
function TeeAsk({ shown, gap, delay }: { shown: boolean; gap: number; delay: number }) {
  const theme = useTheme();
  const copy = useCopy();
  const { labelSwap } = theme.motion;
  const opacity = useSharedValue(shown ? 1 : 0);
  // Mounted while shown or still fading out.
  const [present, setPresent] = useState(shown);
  if (shown && !present) setPresent(true);
  useEffect(() => {
    if (shown) {
      opacity.set(
        withDelay(
          delay + labelSwap.gap,
          withTiming(1, { ...evenWhenReduced, duration: labelSwap.in }),
        ),
      );
      return;
    }
    opacity.set(
      withDelay(
        delay,
        withTiming(0, { ...evenWhenReduced, duration: labelSwap.out }, (finished) => {
          if (finished) scheduleOnRN(setPresent, false);
        }),
      ),
    );
  }, [delay, labelSwap, opacity, shown]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <View style={[styles.slot, { marginTop: gap, height: theme.text.body.lineHeight }]}>
      {present ? (
        <Animated.View style={style}>
          <ThemedText
            variant="body"
            color={theme.colors.textSecondary}
            numberOfLines={1}
            style={styles.centre}
          >
            {copy.round.teeCue}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
}

// Back at once as the turn passes: the next name comes in on its own.
function useMakingRoomStyle(makingRoom: boolean) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const away = useSharedValue(makingRoom ? 1 : 0);
  const drop = useSharedValue(makingRoom ? 1 : 0);
  useEffect(() => {
    const { holeInOne, cssEaseOut, easing, reducedFade } = theme.motion;
    if (!makingRoom) {
      away.set(0);
      drop.set(0);
      return;
    }
    away.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: reduceMotion ? reducedFade : holeInOne.labelFade,
        easing: bezier(cssEaseOut),
      }),
    );
    drop.set(
      reduceMotion
        ? 0
        : withTiming(1, {
            ...evenWhenReduced,
            duration: holeInOne.labelSlide,
            easing: bezier(easing.out),
          }),
    );
  }, [away, drop, makingRoom, reduceMotion, theme.motion]);
  return useAnimatedStyle(() => ({
    opacity: 1 - away.get(),
    transform: [{ translateY: drop.get() * theme.motion.holeInOne.labelDrop }],
  }));
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  label: {
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  labelInner: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  slot: {
    alignSelf: 'stretch',
  },
});
