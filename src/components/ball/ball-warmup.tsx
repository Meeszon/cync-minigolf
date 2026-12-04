import { Canvas } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { Ball } from './ball';
import { useBallArt } from './ball-art';
import { restingPose } from './pose';

/**
 * Draws one tiny, all but invisible ball, so the GPU has the ball shader ready before a screen
 * with balls first needs it (Pick your ball, right after Join a round). Costs one still 4 px
 * canvas, mounted a moment after the screen.
 */
export function BallWarmup() {
  // After the screen is up, so it never holds up the screen's first frame.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 600);
    return () => clearTimeout(timer);
  }, []);
  return ready ? <WarmBall /> : null;
}

function WarmBall() {
  const art = useBallArt();
  const pose = useSharedValue(restingPose(2, 2, 4));
  if (!art) return null;
  return (
    <Canvas style={styles.canvas} colorSpace="srgb" pointerEvents="none">
      <Ball art={art} color="#FFFFFF" pose={pose} />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  canvas: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 4,
    height: 4,
    opacity: 0.01,
  },
});
