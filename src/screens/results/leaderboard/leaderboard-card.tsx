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

import { useCopy } from '@/copy';
import { LoadFailed } from '@/components/load-failed';
import { bezier, useSharedValues } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';
import { textVariants } from '@/theme/typography';

import { RESULTS } from '../results-layout';
import { dotSpot, measureView, type DiscSpots } from '../steps/carry';
import { LeaderboardFlag } from './leaderboard-flag';
import { LeaderboardAxis } from './leaderboard-axis';
import { BOARD, chartHeightIn, leaderboardLayout } from './leaderboard-layout';
import type { LeaderboardView } from './leaderboard-view';

export interface LeaderboardCardHandle {
  enter(landAt: number): void;
  replay(): void;
  discs(): Promise<DiscSpots>;
}

interface LeaderboardCardProps {
  view: LeaderboardView | null;
  failed: boolean;
  onRetry: () => void;
  width: number;
  stageHeight: number;
  carried: SharedValue<boolean>;
  reduceMotion: boolean;
}

const { headingTop, introTop } = RESULTS;
const oneLineTop =
  headingTop + textVariants.stepHeading.lineHeight + introTop + textVariants.intro.lineHeight;

export const LeaderboardCard = forwardRef<LeaderboardCardHandle, LeaderboardCardProps>(
  function LeaderboardCard(
    { view, failed, onRetry, width, stageHeight, carried, reduceMotion },
    ref,
  ) {
    const copy = useCopy();
    const theme = useTheme();
    const B = RESULTS.board;
    const [topHeight, setTopHeight] = useState(oneLineTop);
    const chartHeight = chartHeightIn(stageHeight, topHeight);
    const layout = useMemo(
      () => (view ? leaderboardLayout(view, width, chartHeight) : null),
      [chartHeight, view, width],
    );

    const bars = useSharedValue(1);
    const stems = useSharedValues([1, 1, 1, 1, 1, 1]);
    const labels = useSharedValues([1, 1, 1, 1, 1, 1]);
    const drops = useSharedValues([1, 1, 1, 1, 1, 1]);
    const chartRef = useRef<HostInstance>(null);

    const showAtRest = () =>
      [bars, ...stems, ...labels, ...drops].forEach((v) => {
        cancelAnimation(v);
        v.set(1);
      });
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
        showAtRest();
        if (reduceMotion) return;
        riseBars(B.barsDelay);
        stems.forEach((v) => {
          v.set(0);
          v.set(withDelay(landAt, withTiming(1, { duration: B.stemIn, easing: out })));
        });
        labels.forEach((v) => {
          v.set(0);
          v.set(
            withDelay(landAt + B.labelAfter, withTiming(1, { duration: B.labelIn, easing: out })),
          );
        });
      },
      replay() {
        showAtRest();
        if (reduceMotion) return;
        riseBars(B.barsReplayDelay);
        const pop = bezier(theme.motion.easing.pop);
        leftToRight().forEach((index, j) => {
          const d = B.dropFirst + j * B.dropStep;
          drops[index].set(0);
          drops[index].set(withDelay(d, withTiming(1, { duration: B.dropIn, easing: pop })));
          stems[index].set(0);
          stems[index].set(
            withDelay(d + B.stemAfterDrop, withTiming(1, { duration: B.stemIn, easing: out })),
          );
          labels[index].set(0);
          labels[index].set(
            withDelay(d + B.labelAfterDrop, withTiming(1, { duration: B.labelIn, easing: out })),
          );
        });
      },
      async discs() {
        const box = await measureView(chartRef);
        if (!box || !layout || !view) return {};
        const spots: DiscSpots = {};
        for (const flag of layout.flags) {
          view.flags[flag.index].players.forEach((p, j) => {
            spots[p.ball] = dotSpot(box.x + flag.x, box.y + flag.top + j * BOARD.stack);
          });
        }
        return spots;
      },
    }));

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
            style={[styles.centre, { marginTop: headingTop }]}
          >
            {view?.heading ?? copy.results.steps[2]}
          </ThemedText>
          {view ? (
            <ThemedText
              variant="intro"
              color={theme.colors.textSecondary}
              style={[styles.centre, { marginTop: introTop }]}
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
                            backgroundColor: bar.lit ? B.barLit : B.bar,
                          },
                        ]}
                      />
                    ))}
                  </Animated.View>
                </Animated.View>
              </View>
              <View style={[styles.baseLine, { backgroundColor: B.base }]} />
              {layout.flags.map((flag) => (
                <LeaderboardFlag
                  key={view.flags[flag.index].total}
                  x={flag.x}
                  labelShift={flag.labelShift}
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
            <LeaderboardAxis />
          </View>
        ) : failed ? (
          <LoadFailed
            message={copy.connection.leaderboardFailed}
            retryLabel={copy.error.retry}
            onRetry={onRetry}
          />
        ) : null}
        <View style={[styles.grow, { flexGrow: 0.4 }]} />
      </View>
    );
  },
);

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
});
