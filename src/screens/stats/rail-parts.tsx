import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { Icon } from '@/components/icon';
import { MaskedView } from '@/components/scores/score-grid-mask';
import { ThemedText } from '@/components/themed-text';
import { centredNumberStyle } from '@/theme/fonts/font-metrics';
import { useTheme } from '@/theme/theme-provider';

import { statsColors, statsLayout } from './stats-layout';
import type { PlaceMark, RailMoreView } from './stats-view';

const L = statsLayout;

/** The 2 px line above or below the place; it reaches into the gap between rows. */
export function RailLine({ shown }: { shown: boolean }) {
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

interface MarkProps {
  mark: PlaceMark;
  fill: string;
  /** Its width, so the rail column can grow to the widest place shown. */
  onWidth: (width: number) => void;
}

/** The place, measured in a stage wider than the column, so no place is ever cut short. */
export function Mark({ mark, fill, onWidth }: MarkProps) {
  const theme = useTheme();
  const pillNumber = useMemo(() => centredNumberStyle(theme.text.statsPlaceMine), [theme]);
  const measure = (event: LayoutChangeEvent) => onWidth(event.nativeEvent.layout.width);
  return (
    <View style={[styles.stage, { width: L.markStage }]}>
      {mark.kind === 'number' ? (
        <ThemedText
          onLayout={measure}
          variant="statsPlace"
          color={theme.colors.textTertiary}
          maxFontSizeMultiplier={L.maxFontScale}
          numberOfLines={1}
          style={styles.place}
        >
          {mark.text}
        </ThemedText>
      ) : (
        <View
          onLayout={measure}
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
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[pillNumber, styles.place, { color: theme.colors.ink }]}
          >
            {mark.text}
          </Text>
        </View>
      )}
    </View>
  );
}

interface RailMoreProps {
  more: RailMoreView;
  column: number;
  /** Shows the next players it stands for. */
  onOpen?: (from: number) => void;
}

/** A dashed stretch for the players between shown rows; a tap opens it. */
export function RailMore({ more, column, onOpen }: RailMoreProps) {
  const theme = useTheme();
  const height = more.tail ? L.more.tail : L.more.height;
  const content = (
    <Pressable
      accessible
      accessibilityRole={onOpen ? 'button' : undefined}
      accessibilityLabel={more.accessibilityLabel}
      accessibilityHint={onOpen ? more.accessibilityHint : undefined}
      disabled={!onOpen}
      onPress={() => onOpen?.(more.from)}
      style={[
        styles.row,
        { height, paddingLeft: L.row.padLeft, paddingRight: L.row.padRight, gap: L.row.gap },
      ]}
    >
      <View style={[styles.column, { width: column, marginVertical: -L.rail.gap / 2 }]}>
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
      <View style={[styles.count, { gap: L.more.chevronGap }]}>
        <ThemedText
          variant="statsPlace"
          color={theme.colors.textTertiary}
          maxFontSizeMultiplier={L.maxFontScale}
          style={styles.place}
        >
          {more.text}
        </ThemedText>
        {onOpen ? (
          <Icon name="chevronDown" size={L.more.chevron} color={theme.colors.textTertiary} />
        ) : null}
      </View>
    </Pressable>
  );
  if (!more.tail) return content;
  return (
    <MaskedView maskElement={<View style={[StyleSheet.absoluteFill, styles.tailMask]} />}>
      {content}
    </MaskedView>
  );
}

export const railStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  column: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const styles = StyleSheet.create({
  ...railStyles,
  line: {
    flex: 1,
  },
  place: {
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  stage: {
    alignItems: 'center',
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bars: {
    flex: 1,
  },
  tailMask: {
    backgroundImage: 'linear-gradient(180deg, black, transparent)',
  },
});
