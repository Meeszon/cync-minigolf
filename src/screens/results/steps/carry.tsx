import { forwardRef, useImperativeHandle, type RefObject } from 'react';
import { StyleSheet, View, type HostInstance } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { CentredGlyph } from '@/components/centred-glyph';
import { bezier } from '@/components/motion';
import type { BallId } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';

interface DiscSpot {
  x: number;
  y: number;
  size: number;
  ring: number;
  glyph: number;
}

export type DiscSpots = Partial<Record<BallId, DiscSpot>>;

const GLYPH = 24;
const SHADOW = '0 4px 12px rgba(0,0,0,0.22)';

export function measureView(
  ref: RefObject<HostInstance | null>,
): Promise<{ x: number; y: number; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const view = ref.current;
    if (!view) {
      resolve(null);
      return;
    }
    view.measureInWindow((x, y, width, height) =>
      resolve(width || height ? { x, y, width, height } : null),
    );
  });
}

export async function measureDisc(
  ref: RefObject<HostInstance | null>,
  ring: number,
  glyph: number,
): Promise<DiscSpot | null> {
  const box = await measureView(ref);
  if (!box) return null;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, size: box.width, ring, glyph };
}

export function dotSpot(x: number, y: number): DiscSpot {
  return { x, y, size: RESULTS.dot.size, ring: RESULTS.dot.ring, glyph: 12 };
}

export function movedBy(spots: DiscSpots, dx: number): DiscSpots {
  return Object.fromEntries(
    Object.entries(spots).map(([ball, spot]) => [ball, spot && { ...spot, x: spot.x + dx }]),
  );
}

export interface FlyLayerHandle {
  fly(from: DiscSpots, to: DiscSpots, ms: number, onLanded: () => void): void;
}

interface Flyer {
  ball: BallId;
  initial: string;
  fill: string;
}

export const FlyLayer = forwardRef<FlyLayerHandle, { players: readonly Flyer[] }>(function FlyLayer(
  { players },
  ref,
) {
  const theme = useTheme();
  const progress = useSharedValue(0);
  const flying = useSharedValue(false);
  const routes = useSharedValue<Record<string, { a: DiscSpot; b: DiscSpot }>>({});

  useImperativeHandle(ref, () => ({
    fly(from, to, ms, onLanded) {
      const next: Record<string, { a: DiscSpot; b: DiscSpot }> = {};
      for (const p of players) {
        const a = from[p.ball];
        const b = to[p.ball];
        if (a && b) next[p.ball] = { a, b };
      }
      cancelAnimation(progress);
      routes.set(next);
      progress.set(0);
      flying.set(true);
      progress.set(
        withTiming(1, { duration: ms, easing: bezier(theme.motion.easing.move) }, (done) => {
          'worklet';
          if (!done) return;
          flying.set(false);
          onLanded();
        }),
      );
    },
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {players.map((p) => (
        <FlyingDot
          key={p.ball}
          ball={p.ball}
          initial={p.initial}
          fill={p.fill}
          progress={progress}
          flying={flying}
          routes={routes}
          ink={theme.colors.ink}
          ringColour={theme.colors.text}
        />
      ))}
    </View>
  );
});

function FlyingDot({
  ball,
  initial,
  fill,
  progress,
  flying,
  routes,
  ink,
  ringColour,
}: {
  ball: BallId;
  initial: string;
  fill: string;
  progress: SharedValue<number>;
  flying: SharedValue<boolean>;
  routes: SharedValue<Record<string, { a: DiscSpot; b: DiscSpot }>>;
  ink: string;
  ringColour: string;
}) {
  const dot = useAnimatedStyle(() => {
    const route = routes.get()[ball];
    if (!flying.get() || !route) return { opacity: 0, width: 0, height: 0 };
    const t = progress.get();
    const { a, b } = route;
    const size = a.size + (b.size - a.size) * t;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    return {
      opacity: 1,
      width: size,
      height: size,
      borderRadius: size / 2,
      borderWidth: a.ring + (b.ring - a.ring) * t,
      transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }],
    };
  });
  const glyph = useAnimatedStyle(() => {
    const route = routes.get()[ball];
    if (!route) return { transform: [{ scale: 0.5 }] };
    const t = progress.get();
    const fs = route.a.glyph + (route.b.glyph - route.a.glyph) * t;
    return { transform: [{ scale: fs / GLYPH }] };
  });
  return (
    <Animated.View
      style={[
        styles.dot,
        { backgroundColor: fill, borderColor: ringColour, boxShadow: SHADOW },
        dot,
      ]}
    >
      <Animated.View style={glyph}>
        <CentredGlyph variant="podiumInitial" color={ink}>
          {initial}
        </CentredGlyph>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
