import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/theme-provider';

import { bezier, evenWhenReduced } from './motion';
import { ThemedText } from './themed-text';

export const SEGMENTS = {
  height: 56,
  radius: 22,
  pad: 6,
  thumbRadius: 16,
  thumbShadow: '0 2px 8px rgba(0,0,0,0.12)',
  thumbMs: 300,
} as const;

export interface Segment<T extends string> {
  id: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  segments: readonly Segment<T>[];
  active: T;
  onPick: (id: T) => void;
  /** Its full width. */
  width: number;
  accessibilityLabel: string;
  testID?: string;
}

/** The white thumb carries a dark copy of the labels, so they turn dark exactly where it passes. */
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
  const inner = width - 2 * pad;
  const column = inner / segments.length;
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
    transform: [{ translateX: position.get() * column }],
  }));
  const darkLabels = useAnimatedStyle(() => ({
    transform: [{ translateX: -position.get() * column }],
  }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.row,
        { height, borderRadius: radius, padding: pad, backgroundColor: theme.colors.listBox },
      ]}
    >
      {segments.map((segment) => (
        <Pressable
          key={segment.id}
          testID={testID ? `${testID}-${segment.id}` : undefined}
          accessibilityRole="tab"
          accessibilityLabel={segment.label}
          accessibilityState={{ selected: segment.id === active }}
          onPress={() => onPick(segment.id)}
          style={[styles.tab, { width: column }]}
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
            width: column,
            borderRadius: thumbRadius,
            backgroundColor: theme.colors.primaryFill,
            boxShadow: SEGMENTS.thumbShadow,
          },
          thumb,
        ]}
      >
        <View style={[styles.clip, { borderRadius: thumbRadius }]}>
          <Animated.View style={[styles.row, styles.labels, { width: inner }, darkLabels]}>
            {segments.map((segment) => (
              <View key={segment.id} style={[styles.tab, { width: column }]}>
                <TabLabel color={theme.colors.ink}>{segment.label}</TabLabel>
              </View>
            ))}
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

function TabLabel({ color, children }: { color: string; children: string }) {
  return (
    <ThemedText variant="caps" color={color} numberOfLines={1} allowFontScaling={false}>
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
  },
  thumb: {
    position: 'absolute',
  },
  clip: {
    flex: 1,
    overflow: 'hidden',
  },
});
