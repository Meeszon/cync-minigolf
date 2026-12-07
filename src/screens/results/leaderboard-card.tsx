import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { BallDot } from '@/components/ball/ball-dot';
import { bezier } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { measureView, type DiscSpots } from './carry';
import { BOARD, leaderboardLayout } from './leaderboard-layout';
import { RESULTS } from './results-layout';
import type { LeaderboardView } from './results-view';

export interface LeaderboardCardHandle {
  enter(landAt: number): void;
  replay(): void;
  show(): void;
  discs(): Promise<DiscSpots>;
}

interface LeaderboardCardProps {
  view: LeaderboardView | null;
  width: number;
  stageHeight: number;
  carried: SharedValue<boolean>;
  reduceMotion: boolean;
}

const UNDER =
  RESULTS.board.axisTop + RESULTS.board.axisHeight + RESULTS.board.captionTop + RESULTS.board.axisHeight;

export const LeaderboardCard = forwardRef<LeaderboardCardHandle, LeaderboardCardProps>(
  function LeaderboardCard({ view, width, stageHeight, carried, reduceMotion }, ref) {
    const theme = useTheme();
    const B = RESULTS.board;
    const [topHeight, setTopHeight] = useState(8 + 34 + 8 + 22);
    // The chart takes what the heading and the line leave (a long line may wrap).
    const chartHeight = Math.min(
      BOARD.height,
      Math.max(BOARD.minHeight, stageHeight - topHeight - UNDER - RESULTS.minGrow * 2),
    );
    const layout = useMemo(
      () => (view ? leaderboardLayout(view, width, chartHeight) : null),
      [chartHeight, view, width],
    );

    const bars = useSharedValue(1);
    const stems = [useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1)];
    const labels = [useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1)];
    const drops = [useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1)];
    const chartRef = useRef<HostInstance>(null);

    const all = () => [bars, ...stems, ...labels, ...drops];
    const out = bezier(theme.motion.easing.out);
    const grow = bezier(RESULTS.podium.grow);

    const riseBars = (delay: number) => {
      bars.set(0);
      bars.set(withDelay(delay, withTiming(1, { duration: B.barsRise, easing: grow })));
    };
    const leftToRight = () =>
      layout ? [...layout.flags].sort((a, b) => a.x - b.x).map((f) => f.index) : [];

    useImperativeHandle(ref, () => ({
      enter(landAt) {
        all().forEach((v) => cancelAnimation(v));
        all().forEach((v) => v.set(1));
        if (reduceMotion) return;
        riseBars(B.barsDelay);
        stems.forEach((v) => {
          v.set(0);
          v.set(withDelay(landAt, withTiming(1, { duration: B.stemIn, easing: out })));
        });
        labels.forEach((v) => {
          v.set(0);
          v.set(withDelay(landAt + B.labelAfter, withTiming(1, { duration: B.labelIn, easing: out })));
        });
      },
      replay() {
        all().forEach((v) => cancelAnimation(v));
        all().forEach((v) => v.set(1));
        if (reduceMotion) return;
        riseBars(B.barsReplayDelay);
        const pop = bezier(theme.motion.easing.pop);
        leftToRight().forEach((index, j) => {
          const d = B.dropFirst + j * B.dropStep;
          drops[index].set(0);
          drops[index].set(withDelay(d, withTiming(1, { duration: B.dropIn, easing: pop })));
          stems[index].set(0);
          stems[index].set(withDelay(d + B.stemAfterDrop, withTiming(1, { duration: B.stemIn, easing: out })));
          labels[index].set(0);
          labels[index].set(
            withDelay(d + B.labelAfterDrop, withTiming(1, { duration: B.labelIn, easing: out })),
          );
        });
      },
      show() {
        all().forEach((v) => cancelAnimation(v));
        all().forEach((v) => v.set(1));
      },
      async discs() {
        const box = await measureView(chartRef);
        if (!box || !layout || !view) return {};
        const spots: DiscSpots = {};
        for (const flag of layout.flags) {
          view.flags[flag.index].players.forEach((p, j) => {
            spots[p.ball] = {
              x: box.x + flag.x,
              y: box.y + flag.top + j * BOARD.stack,
              size: RESULTS.dot.size,
              ring: RESULTS.dot.ring,
              glyph: 12,
            };
          });
        }
        return spots;
      },
    }));

    // Clip reveal: the box slides out of the clip while its content stays put.
    const clip = useAnimatedStyle(() => ({
      transform: [{ translateY: (1 - bars.get()) * chartHeight }],
    }));
    const unclip = useAnimatedStyle(() => ({
      transform: [{ translateY: -(1 - bars.get()) * chartHeight }],
    }));
    const glow = theme.gradients.ground.colors[theme.gradients.ground.colors.length - 1];

    return (
      <View style={styles.card}>
        <View onLayout={(e) => setTopHeight(Math.round(e.nativeEvent.layout.height))}>
          <ThemedText
            variant="stepHeading"
            accessibilityRole="header"
            style={[styles.centre, { marginTop: RESULTS.headingTop }]}
          >
            The leaderboard
          </ThemedText>
          {view ? (
            <ThemedText
              variant="intro"
              color={theme.colors.textSecondary}
              style={[styles.centre, { marginTop: RESULTS.introTop }]}
            >
              {view.intro}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.grow} />
        {view && layout ? (
          <View>
            <View
              ref={chartRef}
              accessible
              accessibilityRole="image"
              accessibilityLabel={view.accessibilityLabel}
              style={{ width, height: chartHeight }}
            >
              <View style={[styles.clip, { height: chartHeight }]}>
                <Animated.View style={[StyleSheet.absoluteFill, clip]}>
                  <Animated.View style={[StyleSheet.absoluteFill, unclip]}>
                    {layout.bars.map((bar, k) => (
                      <View
                        key={k}
                        style={[
                          styles.bar,
                          {
                            left: bar.left,
                            width: bar.width,
                            height: bar.height,
                            borderTopLeftRadius: B.barRadius,
                            borderTopRightRadius: B.barRadius,
                            backgroundColor: B.bar,
                          },
                        ]}
                      />
                    ))}
                  </Animated.View>
                </Animated.View>
              </View>
              <View style={[styles.baseLine, { backgroundColor: B.base }]} />
              {layout.flags.map((flag) => (
                <Flag
                  key={view.flags[flag.index].total}
                  x={flag.x}
                  top={flag.top}
                  stemHeight={flag.stem}
                  z={flag.z}
                  label={view.flags[flag.index].label}
                  glow={glow}
                  players={view.flags[flag.index].players}
                  stem={stems[flag.index]}
                  labelIn={labels[flag.index]}
                  drop={drops[flag.index]}
                  carried={carried}
                />
              ))}
            </View>
            <View style={{ height: B.axisHeight, marginTop: B.axisTop }}>
              {layout.ticks.map((t) => (
                <ThemedText
                  key={t.label}
                  variant="chartAxis"
                  color={B.axis}
                  style={[styles.tick, styles.tabular, { left: t.x - 20 }]}
                >
                  {t.label}
                </ThemedText>
              ))}
            </View>
            <ThemedText
              variant="chartAxis"
              color={B.caption}
              style={[styles.centre, { marginTop: B.captionTop }]}
            >
              {view.axisLabel}
            </ThemedText>
          </View>
        ) : null}
        <View style={[styles.grow, { flexGrow: 0.4 }]} />
      </View>
    );
  },
);

function Flag({
  x,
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
  top: number;
  stemHeight: number;
  z: number;
  label: string;
  glow: string;
  players: LeaderboardView['flags'][number]['players'];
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
      transform: [{ translateY: (1 - d) * -B.dropFrom }, { scale: B.dropScale + (1 - B.dropScale) * d }],
    };
  });
  return (
    <View style={[styles.flag, { zIndex: z, transform: [{ translateX: x }, { translateY: top }] }]}>
      <Animated.View
        style={[styles.stem, { height: stemHeight, backgroundColor: B.stem }, stemStyle]}
      />
      <Animated.View style={[styles.label, { top: -BOARD.labelTop }, labelStyle]}>
        <ThemedText
          variant="chartValue"
          numberOfLines={1}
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
  card: {
    flex: 1,
  },
  grow: {
    flexGrow: 1,
    minHeight: RESULTS.minGrow,
  },
  centre: {
    textAlign: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  clip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  bar: {
    position: 'absolute',
    bottom: 0,
  },
  baseLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 1,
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
    left: -100,
    width: 200,
    alignItems: 'center',
  },
  dot: {
    position: 'absolute',
  },
  tick: {
    position: 'absolute',
    top: 0,
    width: 40,
    textAlign: 'center',
  },
});
