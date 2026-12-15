import { Image, Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { VenueCourse } from '@/venue/types';

import { PICK_COURSE as L, snapOffset, type IslandGeometry } from './pick-course-layout';
import { islandLook } from './pick-course-view';

export function CourseIsland({
  course,
  i,
  pos,
  still,
  geometry,
  onPress,
}: {
  course: VenueCourse;
  i: number;
  pos: SharedValue<number>;
  still: boolean;
  geometry: IslandGeometry;
  onPress: () => void;
}) {
  const { shadow } = L;
  const { drift } = geometry;
  const look = useAnimatedStyle(() => {
    const { opacity, translateX, scale } = islandLook(i, pos.get(), still, drift);
    return { opacity, transform: [{ translateX }, { scale }] };
  });
  return (
    <Animated.View
      style={[
        styles.island,
        {
          left: geometry.left + snapOffset(i, geometry.slot),
          top: geometry.top,
          width: geometry.width,
          height: geometry.height,
          shadowOffset: { width: 0, height: shadow.y },
          shadowRadius: shadow.radius,
          shadowOpacity: shadow.opacity,
        },
        look,
      ]}
    >
      <Pressable onPress={onPress} accessible={false} style={styles.fill}>
        {/* Sized outright: an unsized Image takes the asset's own 500 pt width. */}
        <Image
          source={course.island}
          resizeMode="contain"
          style={[styles.absolute, geometry.art]}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
  fill: {
    flex: 1,
  },
  island: {
    position: 'absolute',
    shadowColor: '#000000',
  },
});
