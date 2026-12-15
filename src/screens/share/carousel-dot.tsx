import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { SHARE } from './share-layout';

export function CarouselDot({
  i,
  count,
  pos,
  selected,
  onPress,
}: {
  i: number;
  count: number;
  pos: SharedValue<number>;
  selected: boolean;
  onPress: () => void;
}) {
  const D = SHARE.dot;
  const style = useAnimatedStyle(() => ({
    opacity: D.off + (1 - D.off) * Math.max(0, 1 - Math.abs(i - pos.get())),
  }));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={`Card ${i + 1} of ${count}`}
      accessibilityState={{ selected }}
      style={[styles.dotHit, { width: D.hit, height: D.hit }]}
    >
      <Animated.View
        style={[{ width: D.size, height: D.size, borderRadius: D.size / 2 }, styles.dot, style]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dotHit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    backgroundColor: '#FFFFFF',
  },
});
