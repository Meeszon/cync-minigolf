import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import type { CourseId } from '@/venue/types';
import { useTheme } from '@/theme/theme-provider';

import { protoCopy, type CourseRow } from './courses';

const INLINE = { gap: 22, in: 260, out: 220, lit: 160, dim: 0.6, chevronGap: 4, hit: 10 };

interface InlineTitleProps {
  open: boolean;
  courses: readonly CourseRow[];
  current: CourseId;
  onOpen: () => void;
  onPick: (course: CourseId) => void;
}

/** No overlay: the title itself opens into the row of course names. */
export function InlineTitle({ open, courses, current, onOpen, onPick }: InlineTitleProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const [area, setArea] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});
  const p = useSharedValue(0);
  const slide = useSharedValue(0);
  const easing = bezier(theme.motion.easing.out);

  useEffect(() => {
    const timing = { ...evenWhenReduced, duration: open ? INLINE.in : INLINE.out, easing };
    p.set(withTiming(open ? 1 : 0, timing));
    slide.set(reduceMotion ? (open ? 1 : 0) : withTiming(open ? 1 : 0, timing));
  }, [easing, open, p, reduceMotion, slide]);

  const measured = courses.every((c) => widths[c.id] !== undefined) && area > 0;
  const total =
    courses.reduce((sum, c) => sum + (widths[c.id] ?? 0), 0) + INLINE.gap * (courses.length - 1);
  const slots = slotsFor(courses, widths, area, total);
  const currentWidth = widths[current] ?? 0;
  const chevronSize = theme.round.chevron;

  const chevron = useAnimatedStyle(() => ({ opacity: theme.roundFade.chevron * (1 - p.get()) }));

  const onName = (id: CourseId) => (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    setWidths((prev) => (prev[id] === w ? prev : { ...prev, [id]: w }));
  };

  const currentName = courses.find((c) => c.id === current)?.name ?? '';

  return (
    <View
      style={[styles.area, { opacity: measured ? 1 : 0 }]}
      onLayout={(event) => setArea(event.nativeEvent.layout.width)}
    >
      {courses.map((course, i) => (
        <Name
          key={course.id}
          name={course.name}
          selected={course.id === current}
          open={open}
          p={p}
          slide={slide}
          closedX={slots[i].closed}
          openX={slots[i].open}
          onLayout={onName(course.id)}
          onPress={() => onPick(course.id)}
          accessibilityLabel={`${course.name}, ${course.line}`}
        />
      ))}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.chevron,
          {
            left: area / 2 + currentWidth / 2 + INLINE.chevronGap,
            top: (theme.layout.iconButtonSize - chevronSize) / 2,
          },
          chevron,
        ]}
      >
        <Icon name="chevronDown" size={chevronSize} color={theme.colors.text} />
      </Animated.View>
      {open ? null : (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={protoCopy.changeCourse(currentName)}
          accessibilityState={{ expanded: false }}
        />
      )}
    </View>
  );
}

function slotsFor(
  courses: readonly CourseRow[],
  widths: Record<string, number>,
  area: number,
  total: number,
) {
  const slots: { closed: number; open: number }[] = [];
  let run = area / 2 - total / 2;
  for (const c of courses) {
    const w = widths[c.id] ?? 0;
    slots.push({ closed: area / 2 - w / 2, open: run });
    run += w + INLINE.gap;
  }
  return slots;
}

function Name({
  name,
  selected,
  open,
  p,
  slide,
  closedX,
  openX,
  onLayout,
  onPress,
  accessibilityLabel,
}: {
  name: string;
  selected: boolean;
  open: boolean;
  p: SharedValue<number>;
  slide: SharedValue<number>;
  closedX: number;
  openX: number;
  onLayout: (event: LayoutChangeEvent) => void;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const lit = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    lit.set(withTiming(selected ? 1 : 0, { ...evenWhenReduced, duration: INLINE.lit }));
  }, [lit, selected]);
  const style = useAnimatedStyle(() => {
    const dimmed = INLINE.dim * p.get();
    return {
      opacity: lit.get() + (1 - lit.get()) * dimmed,
      transform: [{ translateX: closedX + (openX - closedX) * slide.get() }],
    };
  });
  return (
    <Animated.View style={[styles.name, style]}>
      <Pressable
        disabled={!open}
        onPress={onPress}
        hitSlop={{ left: INLINE.hit, right: INLINE.hit, top: 0, bottom: 0 }}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled: !open }}
        accessibilityLabel={accessibilityLabel}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        style={styles.press}
      >
        <View onLayout={onLayout}>
          <ThemedText variant="header" numberOfLines={1}>
            {name}
          </ThemedText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    alignSelf: 'stretch',
  },
  name: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  press: {
    flex: 1,
    justifyContent: 'center',
  },
  chevron: {
    position: 'absolute',
  },
});
