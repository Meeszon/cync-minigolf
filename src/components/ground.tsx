import { Canvas, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

/** The venue's background gradient, filling the screen behind the content. */
export function Ground() {
  const { gradients } = useTheme();
  const { width, height } = useWindowDimensions();

  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient
          start={vec(0, 0)}
          end={vec(0, height)}
          colors={[...gradients.ground.colors]}
          positions={[...gradients.ground.positions]}
        />
      </Rect>
    </Canvas>
  );
}
