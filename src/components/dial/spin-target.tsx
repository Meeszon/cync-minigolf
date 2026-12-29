import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, type PanGesture } from 'react-native-gesture-handler';

import { rectRef } from '@/monitoring/touch-log';

import type { DialGeometry } from './dial-seat';

// iOS hit-tests boxes only, so three of them make the ball's circle.
const BOXES = [
  { width: 0.97, height: 0.42 },
  { width: 0.76, height: 0.76 },
  { width: 0.42, height: 0.97 },
];

interface SpinTargetProps {
  gesture: PanGesture;
  geometry: DialGeometry;
}

export const SpinTarget = memo(function SpinTarget({ gesture, geometry }: SpinTargetProps) {
  const { cx, cy, radius, size } = geometry;
  return (
    <GestureDetector gesture={gesture} touchAction="none">
      <View
        ref={rectRef('ball')}
        collapsable={false}
        pointerEvents="box-none"
        style={[
          styles.absolute,
          { left: cx - size / 2, top: cy - radius - size / 2, width: size, height: size },
        ]}
      >
        {BOXES.map(({ width, height }) => (
          <View
            key={width}
            // Without this iOS drops the empty view, and its touches with it.
            collapsable={false}
            style={[
              styles.absolute,
              {
                left: ((1 - width) / 2) * size,
                top: ((1 - height) / 2) * size,
                width: width * size,
                height: height * size,
              },
            ]}
          />
        ))}
      </View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
