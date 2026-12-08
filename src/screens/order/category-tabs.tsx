import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { MENU } from '@/order/menu';
import type { MenuCategoryId } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { menuColors, menuLayout } from './order-menu-layout';

interface CategoryTabsProps {
  active: MenuCategoryId;
  onPick: (category: MenuCategoryId) => void;
}

/** The white thumb carries a dark copy of the labels, so they turn dark exactly where it passes. */
export function CategoryTabs({ active, onPick }: CategoryTabsProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const window = useWindowDimensions();
  const { height, radius, pad, thumbRadius } = menuLayout.segments;
  const inner = window.width - 2 * theme.layout.screenInset - 2 * pad;
  const column = inner / MENU.length;
  const index = MENU.findIndex((category) => category.id === active);
  const position = useSharedValue(index);

  useEffect(() => {
    position.set(
      reduceMotion
        ? index
        : withTiming(index, {
            ...evenWhenReduced,
            duration: theme.motion.orderMenu.thumb,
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
      accessibilityLabel="Menu"
      style={[
        styles.row,
        { height, borderRadius: radius, padding: pad, backgroundColor: theme.colors.listBox },
      ]}
    >
      {MENU.map((category) => (
        <Pressable
          key={category.id}
          testID={`category-${category.id}`}
          accessibilityRole="tab"
          accessibilityLabel={category.name}
          accessibilityState={{ selected: category.id === active }}
          onPress={() => onPick(category.id)}
          style={[styles.tab, { width: column }]}
        >
          <TabLabel color={theme.colors.text}>{category.name}</TabLabel>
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
            boxShadow: menuColors.thumbShadow,
          },
          thumb,
        ]}
      >
        <View style={[styles.clip, { borderRadius: thumbRadius }]}>
          <Animated.View style={[styles.row, styles.labels, { width: inner }, darkLabels]}>
            {MENU.map((category) => (
              <View key={category.id} style={[styles.tab, { width: column }]}>
                <TabLabel color={theme.colors.ink}>{category.name}</TabLabel>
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
