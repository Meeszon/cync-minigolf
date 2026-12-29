import type { ReactNode, Ref } from 'react';
import { StyleSheet, type HostInstance } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { fadeAt } from './step-swipe';

export function StepCard({
  ref,
  shown,
  shift,
  drag,
  current,
  children,
}: {
  ref: Ref<HostInstance>;
  shown: SharedValue<number>;
  shift: SharedValue<number>;
  drag: SharedValue<number>;
  current: boolean;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: shown.get() * fadeAt(drag.get()),
    transform: [{ translateX: shift.get() + drag.get() }],
  }));
  return (
    <Animated.View
      ref={ref}
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents={current ? 'box-none' : 'none'}
      importantForAccessibility={current ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!current}
    >
      {children}
    </Animated.View>
  );
}
