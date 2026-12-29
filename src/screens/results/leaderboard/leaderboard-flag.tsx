import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { BallDot } from '@/components/ball/ball-dot';
import { ThemedText } from '@/components/themed-text';
import type { ResultsPlayer } from '@/domain';

import { RESULTS } from '../results-layout';
import { BOARD } from './leaderboard-layout';

const LABEL_WIDTH = 200;

export function LeaderboardFlag({
  x,
  labelShift,
  top,
  stemHeight,
  z,
  label,
  glow,
  players,
  stem,
  labelIn,
  drop,
  carried,
}: {
  x: number;
  labelShift: number;
  top: number;
  stemHeight: number;
  z: number;
  label: string;
  glow: string;
  players: readonly ResultsPlayer[];
  stem: SharedValue<number>;
  labelIn: SharedValue<number>;
  drop: SharedValue<number>;
  carried: SharedValue<boolean>;
}) {
  const B = RESULTS.board;
  const half = RESULTS.dot.size / 2;
  const stemStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: stem.get() }] }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: labelIn.get(),
    transform: [{ translateY: (1 - labelIn.get()) * B.labelRise }],
  }));
  const dotsStyle = useAnimatedStyle(() => {
    const d = drop.get();
    return {
      opacity: carried.get() ? 0 : Math.min(1, d),
      transform: [
        { translateY: (1 - d) * -B.dropFrom },
        { scale: B.dropScale + (1 - B.dropScale) * d },
      ],
    };
  });
  return (
    <View style={[styles.flag, { zIndex: z, transform: [{ translateX: x }, { translateY: top }] }]}>
      <Animated.View
        style={[styles.stem, { height: stemHeight, backgroundColor: B.stem }, stemStyle]}
      />
      <Animated.View
        style={[
          styles.label,
          { left: labelShift - LABEL_WIDTH / 2, top: -BOARD.labelTop },
          labelStyle,
        ]}
      >
        <ThemedText
          variant="chartValue"
          numberOfLines={1}
          allowFontScaling={false}
          style={[styles.tabular, { textShadowColor: glow, textShadowRadius: 3 }]}
        >
          {label}
        </ThemedText>
      </Animated.View>
      {players.map((p, j) => (
        <Animated.View
          key={p.ball}
          style={[styles.dot, { top: j * BOARD.stack - half, left: -half }, dotsStyle]}
        >
          <BallDot color={p.fill} initial={p.initial} size={RESULTS.dot.size} ring />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  flag: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  },
  stem: {
    position: 'absolute',
    left: -1,
    top: 0,
    width: 2,
    transformOrigin: 'top',
  },
  label: {
    position: 'absolute',
    width: LABEL_WIDTH,
    alignItems: 'center',
  },
  dot: {
    position: 'absolute',
  },
});
