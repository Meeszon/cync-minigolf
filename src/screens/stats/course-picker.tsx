import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
  type HostInstance,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PressableScale } from '@/components/buttons/pressable-scale';
import { cssGradient } from '@/components/ground';
import { Icon } from '@/components/icon';
import { bezier, evenWhenReduced } from '@/components/motion';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { useCopy } from '@/copy';
import type { CourseId } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { pickerPlace, type CourseChoice, type PickerFrom } from './stats-course';
import { statsColors, statsLayout, statsMotion } from './stats-layout';
import { usePickerDismiss } from './use-picker-dismiss';

const L = statsLayout.picker;

interface CoursePickerProps {
  open: boolean;
  /** What opened it: the menu hangs under it and grows from it. */
  from: PickerFrom;
  /** How far the header had scrolled away when it opened. */
  scrolled: number;
  /** Gets the focus back when it closes. */
  trigger: RefObject<HostInstance | null>;
  courses: readonly CourseChoice[];
  current?: CourseId;
  onPick: (course: CourseId) => void;
  onClose: () => void;
}

/** The course menu: a small card under the title or the left button. Any touch outside closes it. */
export function CoursePicker({
  open,
  from,
  scrolled,
  trigger,
  courses,
  current,
  onPick,
  onClose,
}: CoursePickerProps) {
  const copy = useCopy();
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width: screen } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const picked = useRef<HostInstance>(null);
  const p = useSharedValue(0);
  // Mounted only while open or closing, so its rows are out of the tab order once gone.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  usePickerDismiss(open, onClose);

  useEffect(() => {
    if (!mounted) return;
    p.set(
      withTiming(
        open ? 1 : 0,
        {
          ...evenWhenReduced,
          duration: open ? statsMotion.picker.in : statsMotion.picker.out,
          easing: bezier(theme.motion.easing.out),
        },
        (done) => {
          if (done && !open) scheduleOnRN(setMounted, false);
        },
      ),
    );
  }, [mounted, open, p, theme.motion]);

  const wasOpen = useRef(open);
  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    const target = open ? picked : trigger;
    // A frame later: the rows have mounted, and VoiceOver has let go of the backdrop.
    const id = setTimeout(() => moveFocus(target.current), 0);
    return () => clearTimeout(id);
  }, [open, trigger]);

  const card = useAnimatedStyle(() => {
    const k = p.get();
    if (reduceMotion) return { opacity: k };
    return { opacity: k, transform: [{ scale: L.from + (1 - L.from) * k }] };
  });

  if (!mounted) return null;

  const place = pickerPlace(from, {
    screen,
    inset: theme.layout.screenInset,
    button: theme.layout.iconButtonSize,
    headerBottom,
    scrolled,
    width: L.width,
    gap: L.gap,
  });

  return (
    <View style={[StyleSheet.absoluteFill, styles.layer]} pointerEvents={open ? 'auto' : 'none'}>
      <View
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => true}
        onResponderGrant={onClose}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <Animated.View
        accessibilityRole="radiogroup"
        accessibilityLabel={copy.stats.coursePicker}
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        style={[
          styles.card,
          {
            top: place.top,
            left: place.left,
            width: L.width,
            padding: L.pad,
            borderRadius: L.radius,
            backgroundImage: cssGradient(theme.gradients.sheet),
            boxShadow: `inset 0 1px 0 ${theme.colors.sheetEdge}, ${L.shadow}`,
            transformOrigin: `${place.originX}px 0px`,
          },
          card,
        ]}
      >
        {courses.map((course) => {
          const selected = course.id === current;
          return (
            <PressableScale
              key={course.id}
              ref={selected ? picked : undefined}
              press="none"
              pressedFill={statsColors.pickerPressed}
              onPress={() => onPick(course.id)}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityState={{ selected }}
              accessibilityLabel={course.said}
              style={[styles.row, { height: L.row, borderRadius: L.rowRadius }]}
            >
              <View style={styles.text}>
                <ThemedText
                  variant="orderLineName"
                  numberOfLines={1}
                  maxFontSizeMultiplier={statsLayout.maxFontScale}
                >
                  {course.name}
                </ThemedText>
                <ThemedText
                  variant="couponLine"
                  color={theme.colors.textSecondary}
                  numberOfLines={1}
                  maxFontSizeMultiplier={statsLayout.maxFontScale}
                >
                  {course.line}
                </ThemedText>
              </View>
              {selected ? <Icon name="check" size={L.tick} color={theme.colors.text} /> : null}
            </PressableScale>
          );
        })}
      </Animated.View>
    </View>
  );
}

function moveFocus(target: HostInstance | null) {
  if (!target) return;
  if (Platform.OS === 'web') target.focus();
  else AccessibilityInfo.sendAccessibilityEvent(target, 'focus');
}

const styles = StyleSheet.create({
  // Over the header and the nav, like a sheet.
  layer: {
    zIndex: 4,
  },
  card: {
    position: 'absolute',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: L.rowPadLeft,
    paddingRight: L.rowPadRight,
    gap: L.rowGap,
  },
  text: {
    flex: 1,
  },
});
