import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { SEGMENTS, type Segment } from '@/components/segmented-tabs';
import { ThemedText } from '@/components/themed-text';
import type { CourseId } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { statsCopy } from './stats-copy';
import { statsColors, statsLayout } from './stats-layout';

interface CourseSwitchProps {
  courses: readonly Segment<CourseId>[];
  active: CourseId;
  onPick: (course: CourseId) => void;
}

// OPEN: Stats course switch
/** A quiet capsule under the course shown; the period switch below keeps the white thumb. */
export function CourseSwitch({ courses, active, onPick }: CourseSwitchProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { height, pad, tab, radius } = statsLayout.courses;
  const index = Math.max(
    0,
    courses.findIndex((c) => c.id === active),
  );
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
    transform: [{ translateX: position.get() * tab }],
  }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={statsCopy.courseSwitch}
      style={[
        styles.row,
        { height, padding: pad, borderRadius: radius, backgroundColor: theme.colors.listBox },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            top: pad,
            bottom: pad,
            left: pad,
            width: tab,
            borderRadius: radius - pad,
            backgroundColor: statsColors.courseThumb,
          },
          thumb,
        ]}
      />
      {courses.map((course) => {
        const selected = course.id === active;
        return (
          <Pressable
            key={course.id}
            accessibilityRole="tab"
            accessibilityLabel={course.label}
            accessibilityState={{ selected }}
            onPress={() => onPick(course.id)}
            style={[styles.tab, { width: tab }]}
          >
            <ThemedText
              variant="status"
              color={selected ? theme.colors.text : theme.colors.textTertiary}
              numberOfLines={1}
              maxFontSizeMultiplier={statsLayout.maxFontScale}
            >
              {course.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignSelf: 'center',
  },
  thumb: {
    position: 'absolute',
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
