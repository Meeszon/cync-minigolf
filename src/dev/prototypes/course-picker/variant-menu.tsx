import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PressableScale } from '@/components/buttons/pressable-scale';
import { cssGradient } from '@/components/ground';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { protoCopy, type VariantProps } from './courses';

const MENU = {
  width: 232,
  gap: 8,
  radius: 22,
  pad: 6,
  row: 60,
  rowRadius: 16,
  in: 180,
  out: 140,
  from: 0.96,
  shadow: '0 12px 32px rgba(0,0,0,0.28), 0 2px 6px rgba(0,0,0,0.12)',
};

/** Anchored and light: a small card growing out of whatever opened it. */
export function MenuVariant({ open, anchor, courses, current, onPick, onClose }: VariantProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width: screen } = useWindowDimensions();
  const p = useSharedValue(0);
  // Kept while it closes, so it shrinks back to where it came from.
  const [shown, setShown] = useState(anchor);
  if (open && shown !== anchor) setShown(anchor);

  useEffect(() => {
    p.set(
      withTiming(open ? 1 : 0, {
        ...evenWhenReduced,
        duration: open ? MENU.in : MENU.out,
        easing: bezier(theme.motion.easing.out),
      }),
    );
  }, [open, p, theme.motion]);

  const inset = theme.layout.screenInset;
  const left =
    shown.origin === 'badge'
      ? inset
      : Math.min(Math.max(inset, shown.x - MENU.width / 2), screen - inset - MENU.width);
  const originX = shown.x - left;

  const card = useAnimatedStyle(() => {
    const k = p.get();
    if (reduceMotion) return { opacity: k };
    return { opacity: k, transform: [{ scale: MENU.from + (1 - MENU.from) * k }] };
  });

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={copy.common.close}
      />
      <Animated.View
        accessibilityViewIsModal={open}
        accessibilityLabel={protoCopy.picker}
        style={[
          styles.card,
          {
            top: shown.bottom + MENU.gap,
            left,
            width: MENU.width,
            padding: MENU.pad,
            borderRadius: MENU.radius,
            backgroundImage: cssGradient(theme.gradients.sheet),
            boxShadow: `inset 0 1px 0 ${theme.colors.sheetEdge}, ${MENU.shadow}`,
            transformOrigin: `${originX}px 0px`,
          },
          card,
        ]}
      >
        {courses.map((course) => {
          const selected = course.id === current;
          return (
            <PressableScale
              key={course.id}
              press="none"
              pressedFill="rgba(255,255,255,0.1)"
              onPress={() => onPick(course.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${course.name}, ${course.line}`}
              style={[styles.row, { height: MENU.row, borderRadius: MENU.rowRadius }]}
            >
              <View style={styles.text}>
                <ThemedText variant="orderLineName" numberOfLines={1}>
                  {course.name}
                </ThemedText>
                <ThemedText
                  variant="couponLine"
                  color={theme.colors.textSecondary}
                  numberOfLines={1}
                >
                  {course.line}
                </ThemedText>
              </View>
              {selected ? <Icon name="check" size={18} color={theme.colors.text} /> : null}
            </PressableScale>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 16,
    gap: 12,
  },
  text: {
    flex: 1,
  },
});
