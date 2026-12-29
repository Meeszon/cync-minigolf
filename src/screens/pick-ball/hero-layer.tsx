import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { Ball, type BallArt, type BallSpot } from '@/components/ball';
import { Canvas } from '@/components/skia-canvas';
import { useTheme } from '@/theme/theme-provider';

import { ColorRing } from './color-ring';
import type { Seat } from './pick-ball-view';
import type { useHeroBall } from './use-hero-ball';
import { useHeroCarry } from './use-hero-carry';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

interface HeroLayerProps {
  art: BallArt | null;
  hero: ReturnType<typeof useHeroBall>;
  seat: Seat | undefined;
  nameSpot: BallSpot;
  naming: boolean;
  liftStyle: AnimatedStyle;
  tripSeconds: number | null;
}

export function HeroLayer({
  art,
  hero,
  seat,
  nameSpot,
  naming,
  liftStyle,
  tripSeconds,
}: HeroLayerProps) {
  const copy = useCopy();
  const theme = useTheme();
  const carry = useHeroCarry(tripSeconds);
  const aboutBall = { transformOrigin: `${nameSpot.x}px ${nameSpot.y}px` };
  return (
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, carry]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, aboutBall, liftStyle]}>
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
        style={[StyleSheet.absoluteFill, aboutBall, liftStyle]}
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
