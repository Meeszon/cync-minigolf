import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import type { VenueCourse } from '@/venue/types';

import { PICK_COURSE as L } from './pick-course-layout';
import { dotLook, groundOpacity, textLook } from './pick-course-view';

export function useButtonTint(pos: SharedValue<number>, courses: readonly VenueCourse[]) {
  const stops = courses.map((_, i) => i);
  const fills = courses.map((c) => c.colors.buttonFill);
  const edges = courses.map((c) => c.colors.buttonEdge);
  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pos.get(), stops, fills),
    borderColor: interpolateColor(pos.get(), stops, edges),
  }));
}

export function GroundLayer({
  i,
  pos,
  ground,
}: {
  i: number;
  pos: SharedValue<number>;
  ground: string;
}) {
  const style = useAnimatedStyle(() => ({ opacity: groundOpacity(i, pos.get()) }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundImage: ground }, style]}
    />
  );
}

/** One course's copy of a cross-fading part: gone half way to the next course, drifting with it. */
export function Drift({
  i,
  pos,
  still,
  style,
  children,
}: {
  i: number;
  pos: SharedValue<number>;
  still: boolean;
  style: object;
  children: ReactNode;
}) {
  const look = useAnimatedStyle(() => {
    const { opacity, translateX } = textLook(i, pos.get(), still);
    return { opacity, transform: [{ translateX }] };
  });
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}

export function Dot({ i, pos }: { i: number; pos: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const { width, opacity } = dotLook(i, pos.get());
    return { width, opacity };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  dot: {
    height: L.dot.height,
    borderRadius: L.dot.height / 2,
    backgroundColor: '#FFFFFF',
  },
});
