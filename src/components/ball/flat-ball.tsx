import { Canvas } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import type { BallArt } from './ball-art';
import { Ball } from './ball';
import { restingPose } from './pose';

/** Room round the ball on its canvas for its drop shadow. */
const SHADOW_ROOM = 0.2;

interface FlatBallProps {
  art: BallArt | null;
  color: string;
  size: number;
  /** See BallPose.seatMark. */
  seatMark?: number;
  /** Hidden rather than unmounted, so it is back on the very next frame. */
  hidden?: boolean;
}

/** Drawn by the same `Ball` at rest, so a 3D ball can land on it without a jump. */
export function FlatBall({ art, color, size, seatMark = 1, hidden = false }: FlatBallProps) {
  const room = Math.ceil(size * SHADOW_ROOM);
  const canvasSize = size + 2 * room;
  const pose = useSharedValue(
    restingPose(canvasSize / 2, canvasSize / 2, size, { flat: 1, seatMark }),
  );

  useEffect(() => {
    pose.set(restingPose(canvasSize / 2, canvasSize / 2, size, { flat: 1, seatMark }));
  }, [canvasSize, pose, seatMark, size]);

  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      {art ? (
        <Canvas
          colorSpace="srgb"
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: -room,
            top: -room,
            width: canvasSize,
            height: canvasSize,
            opacity: hidden ? 0 : 1,
          }}
        >
          <Ball art={art} color={color} pose={pose} />
        </Canvas>
      ) : null}
    </View>
  );
}
