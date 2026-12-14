import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { BallDot } from '@/components/ball/ball-dot';
import { Crown } from '@/components/crown/crown';
import { bezier, evenWhenReduced } from '@/components/motion';
import { MaskedView } from '@/components/scores/score-grid-mask';
import { ThemedText } from '@/components/themed-text';
import type { Period } from '@/stats/types';
import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { statsColors, statsLayout, statsMotion } from './stats-layout';
import type { PlaceMark, RailMoreView, RailRowView, RailView } from './stats-view';

const L = statsLayout;

interface RankRailProps {
  rows: readonly RailView[];
  empty: string | null;
  /** A new period settles the rail in place. */
  period: Period;
}

export function RankRail({ rows, empty, period }: RankRailProps) {
  const theme = useTheme();
  const settle = useSettle(period);
  return (
    <Animated.View
      accessibilityLabel="Leaderboard, whole course"
      style={[
        styles.card,
        {
          borderRadius: L.rail.radius,
          padding: L.rail.pad,
          gap: L.rail.gap,
          backgroundColor: theme.colors.listBox,
        },
        settle,
      ]}
    >
      {empty ? (
        <View style={[styles.empty, { height: L.row.height }]}>
          <ThemedText variant="listName" color={theme.colors.textSecondary}>
            {empty}
          </ThemedText>
        </View>
      ) : (
        rows.map((row) =>
          row.kind === 'player' ? (
            <RailRow key={row.key} row={row} />
          ) : (
            <RailMore key={row.key} more={row} />
          ),
        )
      )}
    </Animated.View>
  );
}

/** Opacity and a small rise on a new period; nothing on the first show. */
function useSettle(period: Period) {
  const reduceMotion = useReducedMotion();
  const theme = useTheme();
  const p = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduceMotion) return;
    p.set(0);
    p.set(
      withTiming(1, {
        ...evenWhenReduced,
        duration: statsMotion.settle.duration,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [p, period, reduceMotion, theme.motion]);
  const { from, dim } = statsMotion.settle;
  return useAnimatedStyle(() => ({
    opacity: dim + (1 - dim) * p.get(),
    transform: [{ translateY: (1 - p.get()) * from }],
  }));
}

function RailRow({ row }: { row: RailRowView }) {
  const theme = useTheme();
  const gap = row.mark.kind === 'number' ? L.lineGap : 0;
  return (
    <View
      accessible
      accessibilityLabel={row.accessibilityLabel}
      style={[
        styles.row,
        {
          height: L.row.height,
          borderRadius: L.row.radius,
          paddingLeft: L.row.padLeft,
          paddingRight: L.row.padRight,
          gap: L.row.gap,
        },
      ]}
    >
      <View style={[styles.column, { width: L.column }]}>
        <RailLine shown={row.lineAbove} />
        <View style={{ marginVertical: gap }}>
          <Mark mark={row.mark} fill={row.fill} />
        </View>
        <RailLine shown={row.lineBelow} />
      </View>
      <View>
        <BallDot
          color={row.fill}
          size={L.avatar}
          ring
          ringWidth={L.avatarEdge}
          initial={row.initial}
        />
        {row.crown ? (
          <View
            pointerEvents="none"
            style={[styles.crown, { left: L.crown.left, top: L.crown.top }]}
          >
            <Crown width={L.crown.width} edge={L.crown.edge} />
          </View>
        ) : null}
      </View>
      <ThemedText variant="listName" numberOfLines={1} style={styles.name}>
        {row.name}
      </ThemedText>
      <Text
        allowFontScaling={false}
        style={[theme.text.statsScore, styles.score, { color: theme.colors.text }]}
      >
        {row.score}
      </Text>
    </View>
  );
}

/** The 2 px line above or below the place; it reaches into the gap between rows. */
function RailLine({ shown }: { shown: boolean }) {
  return (
    <View
      style={[
        styles.line,
        {
          width: L.line,
          marginVertical: -L.rail.gap / 2,
          backgroundColor: shown ? statsColors.line : 'transparent',
        },
      ]}
    />
  );
}

function Mark({ mark, fill }: { mark: PlaceMark; fill: string }) {
  const theme = useTheme();
  const pillNumber = useMemo(() => centredNumberStyle(theme.text.statsPlaceMine), [theme]);
  switch (mark.kind) {
    case 'number':
      return (
        <ThemedText variant="statsPlace" color={theme.colors.textTertiary} style={styles.place}>
          {mark.text}
        </ThemedText>
      );
    case 'dot':
      return (
        <View
          style={{
            width: L.tieDot,
            height: L.tieDot,
            borderRadius: L.tieDot / 2,
            backgroundColor: statsColors.tieDot,
          }}
        />
      );
    case 'pill':
      return (
        <View
          style={[
            styles.pill,
            {
              minWidth: L.pill.minWidth,
              height: L.pill.height,
              borderRadius: L.pill.height / 2,
              paddingHorizontal: L.pill.padX,
              backgroundColor: fill,
            },
          ]}
        >
          <Text allowFontScaling={false} style={[pillNumber, { color: theme.colors.ink }]}>
            {mark.text}
          </Text>
        </View>
      );
    case 'node':
      return (
        <View
          style={{
            width: L.node,
            height: L.node,
            borderRadius: L.node / 2,
            borderWidth: L.nodeEdge,
            borderColor: theme.colors.text,
            backgroundColor: fill,
          }}
        />
      );
  }
}

function RailMore({ more }: { more: RailMoreView }) {
  const theme = useTheme();
  const height = more.tail ? L.more.tail : L.more.height;
  const content = (
    <View
      accessible
      accessibilityLabel={more.accessibilityLabel}
      style={[
        styles.row,
        { height, paddingLeft: L.row.padLeft, paddingRight: L.row.padRight, gap: L.row.gap },
      ]}
    >
      <View style={[styles.column, { width: L.column, marginVertical: -L.rail.gap / 2 }]}>
        <Svg width={L.line} height={height + L.rail.gap}>
          <Line
            x1={L.line / 2}
            x2={L.line / 2}
            y1={0}
            y2={height + L.rail.gap}
            stroke={statsColors.dash}
            strokeWidth={L.line}
            strokeDasharray={[...L.more.dash]}
          />
        </Svg>
      </View>
      <View style={[styles.bars, { gap: L.more.barGap }]}>
        {L.more.bars.map((width, i) => (
          <View
            key={width}
            style={{
              width,
              height: L.more.bar,
              borderRadius: L.more.bar / 2,
              backgroundColor: statsColors.bars[i],
            }}
          />
        ))}
      </View>
      <ThemedText variant="statsPlace" color={theme.colors.textTertiary}>
        {more.text}
      </ThemedText>
    </View>
  );
  if (!more.tail) return content;
  return (
    <MaskedView maskElement={<View style={[StyleSheet.absoluteFill, styles.tailMask]} />}>
      {content}
    </MaskedView>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'visible',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  column: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    flex: 1,
  },
  place: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  crown: {
    position: 'absolute',
  },
  name: {
    flex: 1,
  },
  score: {
    fontVariant: ['tabular-nums'],
  },
  bars: {
    flex: 1,
  },
  tailMask: {
    backgroundImage: 'linear-gradient(180deg, black, transparent)',
  },
});
