import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced, useSwipedPage } from './motion';
import { columnAt, columnStarts, labelPad, scrollToShow, segmentColumns } from './segment-columns';
import { ThemedText } from './themed-text';

export const SEGMENTS = {
  height: 56,
  radius: 22,
  pad: 6,
  thumbRadius: 16,
  thumbShadow: '0 2px 8px rgba(0,0,0,0.12)',
  thumbMs: 300,
  beside: 40,
} as const;

export interface Segment<T extends string> {
  id: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  segments: readonly Segment<T>[];
  active: T;
  onPick: (id: T) => void;
  width: number;
  accessibilityLabel: string;
  testID?: string;
}

export function SegmentedTabs<T extends string>({
  segments,
  active,
  onPick,
  width,
  accessibilityLabel,
  testID,
}: SegmentedTabsProps<T>) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { height, radius, pad, thumbRadius } = SEGMENTS;
  const [labels, setLabels] = useState<Readonly<Record<string, number>>>({});
  const { widths, starts, scrolls } = useMemo(() => {
    const columns = segmentColumns(
      segments.map(({ label }) => labels[label] ?? 0),
      width - 2 * pad,
    );
    return { ...columns, starts: columnStarts(columns.widths) };
  }, [labels, pad, segments, width]);
  const index = segments.findIndex((s) => s.id === active);
  const position = useSharedValue(index);

  useEffect(() => {
    position.set(
      reduceMotion
        ? index
        : withTiming(index, {
            ...evenWhenReduced,
            duration: SEGMENTS.thumbMs,
            easing: bezier(theme.motion.easing.out),
          }),
    );
  }, [index, position, reduceMotion, theme.motion]);

  const thumb = useAnimatedStyle(() => ({
    width: columnAt(widths, position.get()),
    transform: [{ translateX: columnAt(starts, position.get()) }],
  }));
  const darkLabels = useAnimatedStyle(() => ({
    transform: [{ translateX: -columnAt(starts, position.get()) }],
  }));

  const row = (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.row, { height, padding: pad }]}
    >
      {segments.map((segment, i) => (
        <Pressable
          key={segment.id}
          testID={testID ? `${testID}-${segment.id}` : undefined}
          accessibilityRole="tab"
          accessibilityLabel={segment.label}
          aria-selected={segment.id === active}
          onPress={() => onPick(segment.id)}
          style={[styles.tab, { width: widths[i] }]}
        >
          <TabLabel color={theme.colors.text}>{segment.label}</TabLabel>
        </Pressable>
      ))}
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.thumb,
          {
            top: pad,
            bottom: pad,
            left: pad,
            borderRadius: thumbRadius,
            backgroundColor: theme.colors.primaryFill,
            boxShadow: SEGMENTS.thumbShadow,
          },
          thumb,
        ]}
      >
        <View style={[styles.clip, { borderRadius: thumbRadius }]}>
          <Animated.View
            style={[
              styles.row,
              styles.labels,
              { width: widths.reduce((sum, w) => sum + w, 0) },
              darkLabels,
            ]}
          >
            {segments.map((segment, i) => (
              <View key={segment.id} style={[styles.tab, { width: widths[i] }]}>
                <TabLabel color={theme.colors.ink}>{segment.label}</TabLabel>
              </View>
            ))}
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );

  return (
    <View
      style={[
        { height, borderRadius: radius, backgroundColor: theme.colors.listBox },
        scrolls && styles.clipped,
      ]}
    >
      {scrolls ? (
        <TabScroller start={starts[index] ?? 0} column={widths[index] ?? 0} view={width}>
          {row}
        </TabScroller>
      ) : (
        row
      )}
      <LabelWidths
        labels={segments.map(({ label }) => label)}
        onWidth={(label, w) =>
          setLabels((known) => (known[label] === w ? known : { ...known, [label]: w }))
        }
      />
    </View>
  );
}

interface TabScrollerProps {
  start: number;
  column: number;
  view: number;
  children: ReactNode;
}

function TabScroller({ start, column, view, children }: TabScrollerProps) {
  const reduceMotion = useReducedMotion();
  const scroller = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const x = useRef(0);
  const native = useNativeGesture({ block: useSwipedPage()?.pan });
  useEffect(() => {
    const shown = { start: SEGMENTS.pad + start, width: column };
    const to = scrollToShow(x.current, shown, view, SEGMENTS.beside);
    if (to !== x.current) scroller.current?.scrollTo({ x: to, animated: !reduceMotion });
  }, [column, reduceMotion, start, view]);
  return (
    <GestureDetector gesture={native}>
      <Animated.ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={(event) => {
          x.current = event.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
      >
        {children}
      </Animated.ScrollView>
    </GestureDetector>
  );
}

interface LabelWidthsProps {
  labels: readonly string[];
  onWidth: (label: string, width: number) => void;
}

function LabelWidths({ labels, onWidth }: LabelWidthsProps) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.measure}
    >
      <View style={styles.unbounded}>
        {labels.map((label) => (
          <View
            key={label}
            onLayout={(event) => onWidth(label, Math.ceil(event.nativeEvent.layout.width))}
          >
            <TabLabel color="transparent">{label}</TabLabel>
          </View>
        ))}
      </View>
    </View>
  );
}

function TabLabel({ color, children }: { color: string; children: string }) {
  return (
    <ThemedText variant="orderLineName" color={color} numberOfLines={1} allowFontScaling={false}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  labels: {
    flex: 1,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: labelPad,
  },
  thumb: {
    position: 'absolute',
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
  },
  clipped: {
    overflow: 'hidden',
  },
  measure: {
    position: 'absolute',
    width: 0,
    height: 0,
    overflow: 'hidden',
  },
  unbounded: {
    position: 'absolute',
    width: 2000,
    alignItems: 'flex-start',
  },
});
