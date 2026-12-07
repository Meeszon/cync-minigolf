import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { bezier } from '../motion/easing';
import { useShake } from '../motion/use-shake';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** When each step of the code-accepted sequence starts, in ms after the code is right. */
export const ACCEPTED = {
  /** Between one box turning white and the next. */
  stagger: 50,
  merge: 420,
  disc: 540,
} as const;

interface CodeBoxesProps {
  value: string;
  length?: number;
  /** Rings the box the next digit goes in. */
  typing: boolean;
  /** Goes up by one per wrong code; each bump shakes the row. */
  shakeCount: number;
  accepted: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
  testID?: string;
}

export function CodeBoxes({
  value,
  length = 4,
  typing,
  shakeCount,
  accepted,
  onPress,
  accessibilityLabel,
  testID,
}: CodeBoxesProps) {
  const theme = useTheme();
  const shake = useShake(shakeCount);
  const { codeBoxWidth: w, codeBoxHeight: h, codeBoxGap: gap } = theme.layout;
  const rowWidth = length * w + (length - 1) * gap;
  const current = typing && value.length < length ? value.length : -1;

  return (
    <PressableScale
      press="none"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: value ? value.split('').join(' ') : 'empty' }}
      disabled={!onPress}
      onPress={onPress}
      testID={testID}
      style={{ width: rowWidth, height: h }}
    >
      <Animated.View style={[styles.row, { gap }, shake]}>
        {Array.from({ length }, (_, i) => (
          <CodeBox
            key={i}
            index={i}
            digit={value[i]}
            current={i === current}
            accepted={accepted}
            toCentre={(rowWidth - w) / 2 - i * (w + gap)}
          />
        ))}
      </Animated.View>
      <AcceptedDisc shown={accepted} size={h} />
    </PressableScale>
  );
}

interface CodeBoxProps {
  index: number;
  digit: string | undefined;
  current: boolean;
  accepted: boolean;
  toCentre: number;
}

function CodeBox({ index, digit, current, accepted, toCentre }: CodeBoxProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { colors, motion } = theme;
  const ring = useSharedValue(current ? 1 : 0);
  const white = useSharedValue(0);
  const pop = useSharedValue(1);
  const merge = useSharedValue(0);

  useEffect(() => {
    ring.set(withTiming(current ? 1 : 0, { duration: 150 }));
  }, [current, ring]);

  useEffect(() => {
    if (!accepted) {
      white.set(0);
      merge.set(0);
      return;
    }
    const at = reduceMotion ? 0 : index * ACCEPTED.stagger;
    white.set(withDelay(at, withTiming(1, { duration: 180 })));
    if (!reduceMotion) {
      const out = bezier(motion.easing.out);
      pop.set(
        withDelay(
          at,
          withSequence(
            withTiming(1.06, { duration: 110, easing: out }),
            withTiming(1, { duration: 110, easing: out }),
          ),
        ),
      );
    }
    merge.set(
      withDelay(
        reduceMotion ? 60 : ACCEPTED.merge,
        withTiming(1, { duration: 280, easing: bezier(motion.easing.move) }),
      ),
    );
  }, [accepted, index, merge, motion, pop, reduceMotion, white]);

  const boxStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(white.get(), [0, 1], [colors.field, colors.primaryFill]),
    opacity: 1 - Math.min(1, merge.get() * 1.4),
    transform: reduceMotion
      ? []
      : [{ translateX: toCentre * merge.get() }, { scale: pop.get() * (1 - 0.6 * merge.get()) }],
  }));
  const restRing = useAnimatedStyle(() => ({ opacity: (1 - ring.get()) * (1 - white.get()) }));
  const activeRing = useAnimatedStyle(() => ({ opacity: ring.get() * (1 - white.get()) }));
  const digitStyle = useAnimatedStyle(() => ({
    color: interpolateColor(white.get(), [0, 1], [colors.text, colors.ink]),
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        {
          width: theme.layout.codeBoxWidth,
          height: theme.layout.codeBoxHeight,
          borderRadius: theme.radii.lg,
        },
        boxStyle,
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: theme.radii.lg, borderWidth: 1.5, borderColor: colors.fieldRing },
          restRing,
        ]}
      />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: theme.radii.lg, borderWidth: 2, borderColor: colors.fieldRingActive },
          activeRing,
        ]}
      />
      {digit ? (
        <Animated.Text style={[theme.text.codeDigit, digitStyle]}>{digit}</Animated.Text>
      ) : (
        <View style={[styles.dot, { backgroundColor: colors.placeholderDot }]} />
      )}
    </Animated.View>
  );
}

function AcceptedDisc({ shown, size }: { shown: boolean; size: number }) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { motion } = theme;
  const progress = useSharedValue(0);
  const tick = useSharedValue(0);

  useEffect(() => {
    if (!shown) {
      progress.set(0);
      tick.set(0);
      return;
    }
    const at = reduceMotion ? 60 : ACCEPTED.disc;
    progress.set(
      withDelay(at, withTiming(1, { duration: 420, easing: bezier(motion.easing.pop) })),
    );
    tick.set(
      withDelay(
        at + 160,
        withTiming(1, { duration: reduceMotion ? 0 : 280, easing: bezier(motion.easing.out) }),
      ),
    );
  }, [motion, progress, reduceMotion, shown, tick]);

  const discStyle = useAnimatedStyle(() => ({
    // Fully opaque early in the scale-up.
    opacity: Math.min(1, progress.get() * 2.6),
    transform: reduceMotion ? [] : [{ scale: 0.4 + 0.6 * progress.get() }],
  }));
  const tickProps = useAnimatedProps(() => ({ strokeDashoffset: 40 * (1 - tick.get()) }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.disc,
        {
          width: size,
          height: size,
          marginLeft: -size / 2,
          borderRadius: size / 2,
          backgroundColor: theme.colors.primaryFill,
        },
        discStyle,
      ]}
    >
      <Svg width={36} height={36} viewBox="0 0 36 36" fill="none">
        <AnimatedPath
          d="M9 18.5l6 6 12-13"
          stroke={theme.colors.ink}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={[40, 40]}
          animatedProps={tickProps}
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  disc: {
    position: 'absolute',
    top: 0,
    left: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
