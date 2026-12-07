import { memo, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type EntryAnimationsValues,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import { motion } from '@/theme/motion';

import { ROUND_COPY } from './round-copy';

/** In from 4 px below, after `delay`, ease-out (the walkthrough's lblA / lblB / lblL). */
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

/**
 * The live player's name and "TO PUTT" under the ball. On each turn the old name goes at once and
 * the new one comes in from 4 px below (360 ms after 240 ms); the first one, as the round starts,
 * at 820 ms over 420 ms. A screen that comes in with the round on shows it at once.
 */
export const LiveLabel = memo(function LiveLabel({
  name,
  live,
  top,
  firstDelay,
  landing,
  makingRoom,
  momentsPassed,
}: {
  name: string | null;
  live: string | null;
  top: number;
  firstDelay: number;
  landing: boolean;
  /** A hole in one plays: the label fades and drops 6 until the turn passes. */
  makingRoom: boolean;
  /** Hole in one moments passed: the label comes in again after each, even for the same player. */
  momentsPassed: number;
}) {
  const theme = useTheme();
  const { turnLabel, start } = theme.motion;
  const awayStyle = useMakingRoomStyle(makingRoom);
  // How many players have had the turn while this screen is up.
  const [turns, setTurns] = useState({ live, count: live ? 1 : 0 });
  if (turns.live !== live) setTurns({ live, count: turns.count + (live ? 1 : 0) });
  const [mountedLive] = useState(live !== null);
  const entering =
    landing && turns.count <= 1
      ? labelIn(firstDelay, start.labelDuration, turnLabel.from)
      : labelIn(turnLabel.delay, turnLabel.duration, turnLabel.from);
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
          style={styles.labelInner}
        >
          <ThemedText variant="title" numberOfLines={1} style={styles.centre}>
            {name}
          </ThemedText>
          <ThemedText variant="cue" style={[styles.centre, { marginTop: theme.round.labelCueGap }]}>
            {ROUND_COPY.cue}
          </ThemedText>
        </Animated.View>
      </LayoutAnimationConfig>
    </Animated.View>
  );
});

/**
 * The label making room for a hole in one: out over 220 ms ease-out, down 6 over 360 ms on `out`
 * (Reduce Motion: only the fade). It is back at once as the turn passes, when the next name comes
 * in on its own (from 4 below, 240 ms on).
 */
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
});
