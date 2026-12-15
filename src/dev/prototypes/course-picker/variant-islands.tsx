import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { cssGradient } from '@/components/ground';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { SheetTitle } from '@/components/sheet/sheet';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { protoCopy, type CourseRow, type VariantProps } from './courses';

const ISLANDS = {
  gap: 12,
  tileHeight: 248,
  tileRadius: 28,
  artTop: 18,
  art: 1.05,
  titleBelowHeader: 28,
  tilesBelowTitle: 24,
  scrim: 'rgba(4,20,14,0.72)',
  in: 280,
  out: 180,
  stagger: 50,
  from: 16,
  scale: 0.96,
  badge: 28,
};

/** Visual and rich: the courses' islands side by side, like a small Pick your course. */
export function IslandsVariant({ open, anchor, courses, current, onPick, onClose }: VariantProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { width: screen } = useWindowDimensions();
  const p = useSharedValue(0);
  const [origin, setOrigin] = useState(anchor);
  if (open && origin !== anchor) setOrigin(anchor);

  useEffect(() => {
    p.set(
      withTiming(open ? 1 : 0, {
        ...evenWhenReduced,
        duration: open ? ISLANDS.in : ISLANDS.out,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [open, p, theme.motion]);

  const scrim = useAnimatedStyle(() => ({ opacity: p.get() }));
  const content = useAnimatedStyle(() => {
    if (reduceMotion) return { opacity: p.get() };
    const k = ISLANDS.scale + (1 - ISLANDS.scale) * p.get();
    return { opacity: p.get(), transform: [{ scale: k }] };
  });

  const inset = theme.layout.screenInset;
  const tileWidth = (screen - 2 * inset - ISLANDS.gap * (courses.length - 1)) / courses.length;
  const headerTop = insets.top + theme.layout.headerOffset;
  const headerBottom = headerTop + theme.layout.iconButtonSize;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ISLANDS.scrim }, scrim]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={copy.common.close}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      </Animated.View>
      <Animated.View
        pointerEvents="box-none"
        accessibilityViewIsModal={open}
        accessibilityLabel={protoCopy.picker}
        style={[
          StyleSheet.absoluteFill,
          { transformOrigin: `${origin.x}px ${origin.bottom}px` },
          content,
        ]}
      >
        <View style={[styles.close, { top: headerTop, right: inset }]}>
          <RoundIconButton icon="dismiss" label={copy.common.close} onPress={onClose} />
        </View>
        <View pointerEvents="none" style={{ marginTop: headerBottom + ISLANDS.titleBelowHeader }}>
          <SheetTitle>{protoCopy.picker}</SheetTitle>
        </View>
        <View
          pointerEvents="box-none"
          style={[
            styles.tiles,
            { marginTop: ISLANDS.tilesBelowTitle, paddingHorizontal: inset, gap: ISLANDS.gap },
          ]}
        >
          {courses.map((course, i) => (
            <Tile
              key={course.id}
              course={course}
              i={i}
              open={open}
              width={tileWidth}
              selected={course.id === current}
              onPress={() => onPick(course.id)}
            />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

function Tile({
  course,
  i,
  open,
  width,
  selected,
  onPress,
}: {
  course: CourseRow;
  i: number;
  open: boolean;
  width: number;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(
      withDelay(
        open ? i * ISLANDS.stagger : 0,
        withTiming(open ? 1 : 0, {
          ...evenWhenReduced,
          duration: open ? ISLANDS.in : ISLANDS.out,
          easing: bezier(theme.motion.easing.out),
        }),
      ),
    );
  }, [i, open, rise, theme.motion]);
  const look = useAnimatedStyle(() => {
    if (reduceMotion) return {};
    return { transform: [{ translateY: (1 - rise.get()) * ISLANDS.from }] };
  });
  const art = width * ISLANDS.art;
  return (
    <Animated.View style={look}>
      <PressableScale
        press="pill"
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${course.name}, ${course.line}`}
        style={[
          styles.tile,
          {
            width,
            height: ISLANDS.tileHeight,
            borderRadius: ISLANDS.tileRadius,
            backgroundImage: cssGradient(course.course.gradients.ground),
            borderColor: selected ? theme.colors.primaryFill : 'rgba(255,255,255,0.14)',
          },
        ]}
      >
        <View style={[styles.art, { top: ISLANDS.artTop }]} pointerEvents="none">
          <Image
            source={course.island}
            resizeMode="contain"
            style={{ width: art, height: art * 0.8 }}
          />
        </View>
        <View style={styles.words} pointerEvents="none">
          <ThemedText variant="heading" numberOfLines={1}>
            {course.name}
          </ThemedText>
          <ThemedText variant="couponLine" color={theme.colors.textSecondary} numberOfLines={1}>
            {course.line}
          </ThemedText>
        </View>
        {selected ? (
          <View
            style={[
              styles.badge,
              {
                width: ISLANDS.badge,
                height: ISLANDS.badge,
                backgroundColor: theme.colors.primaryFill,
              },
            ]}
          >
            <Icon name="check" size={16} color={course.course.colors.ink} />
          </View>
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  close: {
    position: 'absolute',
    zIndex: 1,
  },
  tiles: {
    flexDirection: 'row',
  },
  tile: {
    overflow: 'hidden',
    borderWidth: 2,
    boxShadow: '0 18px 40px rgba(0,0,0,0.3)',
  },
  art: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  words: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    gap: 2,
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
