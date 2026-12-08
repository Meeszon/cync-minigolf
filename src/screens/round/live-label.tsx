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

import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import { motion } from '@/theme/motion';

import { ROUND_COPY } from './round-copy';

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

function labelOut(duration: number, lift: number) {
  const easing = bezier(motion.cssEaseOut);
  return () => {
    'worklet';
    return {
      initialValues: { opacity: 1, transform: [{ translateY: 0 }] },
      animations: {
        opacity: withTiming(0, { duration, easing }),
        transform: [{ translateY: withTiming(-lift, { duration, easing }) }],
      },
    };
  };
}

/**
 * Who's up under the live spot: the name, then "TO PUTT", or "PLACE YOUR BALL" while the app
 * waits for that ball on the tee. Shown at once if the round was on.
 */
export const LiveLabel = memo(function LiveLabel({
  name,
  live,
  onTee,
  top,
  firstDelay,
  landing,
  makingRoom,
  momentsPassed,
}: {
  name: string | null;
  live: string | null;
  onTee: boolean;
  top: number;
  firstDelay: number;
  landing: boolean;
  makingRoom: boolean;
  /** The label comes in again after each moment, even for the same player. */
  momentsPassed: number;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { turnLabel, start, labelSwap, dial } = theme.motion;
  // The cue only changes under one name as that ball rolls onto the tee: TO PUTT comes in on its landing.
  const swapAt = reduceMotion ? 0 : dial.travel - labelSwap.gap;
  const awayStyle = useMakingRoomStyle(makingRoom);
  const [turns, setTurns] = useState({ live, count: live ? 1 : 0 });
  if (turns.live !== live) setTurns({ live, count: turns.count + (live ? 1 : 0) });
  const [mountedLive] = useState(live !== null);
  const entering =
    landing && turns.count <= 1
      ? labelIn(firstDelay, start.labelDuration, turnLabel.from)
      : labelIn(turnLabel.delay, turnLabel.duration, turnLabel.from);
  // Gone before the next name starts in, so two names never show at once.
  const exiting = labelOut(turnLabel.out, reduceMotion ? 0 : turnLabel.lift);
  if (!live || name === null) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.absolute,
        styles.label,
        { top, paddingHorizontal: theme.layout.screenInset },
        awayStyle,
      ]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <LayoutAnimationConfig skipEntering={mountedLive && momentsPassed === 0}>
        <Animated.View
          key={`${live}:${momentsPassed}`}
          entering={entering}
          exiting={exiting}
          style={styles.labelInner}
        >
          <ThemedText variant="title" numberOfLines={1} style={styles.centre}>
            {name}
          </ThemedText>
          <Cue
            text={onTee ? ROUND_COPY.cue : ROUND_COPY.teeCue}
            gap={theme.round.labelCueGap}
            delay={swapAt}
          />
        </Animated.View>
      </LayoutAnimationConfig>
    </Animated.View>
  );
});

/** The two cues stay mounted and cross-fade in place, as a button's label does, `delay` on. */
function Cue({ text, gap, delay }: { text: string; gap: number; delay: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.cue, { marginTop: gap, height: theme.text.cue.lineHeight }]}>
      {[ROUND_COPY.cue, ROUND_COPY.teeCue].map((option) => (
        <CueText key={option} text={option} shown={option === text} delay={delay} />
      ))}
    </View>
  );
}

function CueText({ text, shown, delay }: { text: string; shown: boolean; delay: number }) {
  const { labelSwap } = useTheme().motion;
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
  if (!present) return null;
  return (
    <Animated.View style={[styles.cueText, style]}>
      <ThemedText variant="cue" numberOfLines={1} style={styles.centre}>
        {text}
      </ThemedText>
    </Animated.View>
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
  cue: {
    alignSelf: 'stretch',
  },
  cueText: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
  },
});
