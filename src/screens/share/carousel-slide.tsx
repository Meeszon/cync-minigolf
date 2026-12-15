import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { SHARE } from './share-layout';

const C = SHARE.card;

export function CarouselSlide({
  i,
  pos,
  lay,
  left,
  top,
  onHeight,
  children,
}: {
  i: number;
  pos: SharedValue<number>;
  lay: SharedValue<number> | null;
  left: number;
  top: number;
  onHeight: (h: number) => void;
  children: ReactNode;
}) {
  const tilt = C.tilt[i] ?? 0;
  const slide = useAnimatedStyle(() => {
    const p = pos.get();
    const d = Math.min(Math.abs(i - p), 1);
    return {
      transform: [
        { translateX: (i - p) * C.step },
        { scale: C.scale * (1 - C.sideShrink * d) },
        { rotate: `${tilt * (1 - d)}deg` },
      ],
    };
  });
  const dim = useAnimatedStyle(() => ({
    opacity: C.sideDim * Math.min(Math.abs(i - pos.get()), 1),
  }));
  const L = SHARE.layDown;
  const laid = useAnimatedStyle(() => {
    const l = lay ? lay.get() : 1;
    return {
      transform: [
        { translateY: L.from * (1 - l) },
        { rotate: `${L.tilt * (1 - l)}deg` },
        { scale: L.scale + (1 - L.scale) * l },
      ],
    };
  });
  return (
    <Animated.View
      style={[styles.slide, { left, top, width: C.width, height: C.slot }, slide]}
      pointerEvents="box-none"
    >
      <Animated.View
        style={laid}
        onLayout={(e) => onHeight(Math.round(e.nativeEvent.layout.height))}
      >
        {children}
        <Animated.View pointerEvents="none" style={[styles.dim, dim]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slide: {
    position: 'absolute',
    justifyContent: 'center',
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
    borderRadius: SHARE.paper.radiusBottom,
  },
});
