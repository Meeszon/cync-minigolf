import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

export function StepCard({
  shown,
  shift,
  current,
  children,
}: {
  shown: SharedValue<number>;
  shift: SharedValue<number>;
  current: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: shift.get() }],
  }));
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={current ? 'box-none' : 'none'}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!current}
    >
      {children}
    </Animated.View>
  );
}
