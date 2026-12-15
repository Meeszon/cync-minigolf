import { Canvas } from '@shopify/react-native-skia';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { Ball, type BallArt, type BallSpot } from '@/components/ball';
import { useTheme } from '@/theme/theme-provider';

import { ColorRing } from './color-ring';
import type { Seat } from './pick-ball-view';
import type { useHeroBall } from './use-hero-ball';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

interface HeroLayerProps {
  art: BallArt | null;
  hero: ReturnType<typeof useHeroBall>;
  /** The seat the hero ball stands for. */
  seat: Seat | undefined;
  /** Where the ball rests on Your name, the spot that takes a finger. */
  nameSpot: BallSpot;
  naming: boolean;
  /** The keyboard's lift. */
  liftStyle: AnimatedStyle;
}

/** The one moving 3D ball, its colour ring, and the spot that spins it on Your name. */
export function HeroLayer({ art, hero, seat, nameSpot, naming, liftStyle }: HeroLayerProps) {
  const copy = useCopy();
  const theme = useTheme();
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, liftStyle]}>
        {/* Always there (empty until a ball rises), so the hero draws on its first frame. */}
        {art ? (
          <Canvas style={StyleSheet.absoluteFill} colorSpace="srgb">
            <Ball art={art} color={seat?.print ?? theme.colors.primaryFill} pose={hero.pose} />
          </Canvas>
        ) : null}
        {seat ? <ColorRing pose={hero.pose} t={hero.ring} color={seat.print} /> : null}
      </Animated.View>

      {/* Its own layer, so only the ball itself takes a finger (to spin it). */}
      <Animated.View
        pointerEvents={naming ? 'box-none' : 'none'}
        style={[StyleSheet.absoluteFill, liftStyle]}
      >
        {seat ? (
          <GestureDetector gesture={hero.spinGesture}>
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={copy.pickBall.yourBall(seat.colorName, theme.venue.name)}
              style={[
                styles.absolute,
                {
                  left: nameSpot.x - nameSpot.size / 2,
                  top: nameSpot.y - nameSpot.size / 2,
                  width: nameSpot.size,
                  height: nameSpot.size,
                },
              ]}
            />
          </GestureDetector>
        ) : null}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
