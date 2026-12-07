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

/** The live player's name and "TO PUTT" under the ball; shown at once if the round was on. */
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
  makingRoom: boolean;
  /** The label comes in again after each moment, even for the same player. */
  momentsPassed: number;
}) {
  const theme = useTheme();
  const { turnLabel, start } = theme.motion;
  const awayStyle = useMakingRoomStyle(makingRoom);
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
});
