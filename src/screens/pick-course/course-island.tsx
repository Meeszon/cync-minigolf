import { Image, Platform, Pressable, StyleSheet } from 'react-native';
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
        },
        islandShadow,
        look,
      ]}
    >
      <Pressable onPress={onPress} accessible={false} style={styles.fill}>
        {/* Sized outright: an unsized Image takes the asset's own pixel size. */}
        <Image
          source={course.island}
          resizeMode="contain"
          style={{ width: geometry.width, height: geometry.height }}
        />
      </Pressable>
    </Animated.View>
  );
}

const { shadow } = L;

// Web turns shadow props into a box-shadow around the box, not the island's outline.
const islandShadow = Platform.select({
  web: { filter: `drop-shadow(0 ${shadow.y}px ${shadow.radius}px rgba(0,0,0,${shadow.opacity}))` },
  default: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: shadow.y },
    shadowRadius: shadow.radius,
    shadowOpacity: shadow.opacity,
  },
});

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  island: {
    position: 'absolute',
  },
});
