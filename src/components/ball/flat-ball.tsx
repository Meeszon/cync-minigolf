import { Canvas } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import type { BallArt } from './ball-art';
import { Ball } from './ball';
import { restingPose } from './pose';

/** Room round the ball on its canvas for its drop shadow (size / 30 down, size / 9 blur). */
const SHADOW_ROOM = 0.2;

interface FlatBallProps {
  /** From useBallArt(), shared by every ball on the screen. Null while it loads (nothing shows). */
  art: BallArt | null;
  /** The print colour (BallColor.print). */
  color: string;
  /** Diameter in points. */
  size: number;
  /** The mark's size against a Pick your ball seat's (see BallPose.seatMark). */
  seatMark?: number;
  /**
   * Hidden (a 3D ball is drawn over this spot instead). Hidden rather than removed, so it is back
   * on the very next frame.
   */
  hidden?: boolean;
}

/**
 * The flat seat ball on its own: the white ball with the venue's mark in the ball's colour,
 * drawn by the same `Ball` at rest, so a 3D ball can land on it without a jump. Its small canvas
 * never redraws while the ball is still. It takes `size` × `size` in the layout; the drop shadow
 * spills over the edges.
 */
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
