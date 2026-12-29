import { memo, useMemo, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDerivedValue, useReducedMotion } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import type { BallArt } from '@/components/ball';
import { BallDial, type BallDialHandle, type DialBall } from '@/components/dial/ball-dial';
import { DialCircle } from '@/components/dial/dial-circle';
import { useSwipedPage } from '@/components/motion';
import { colorsOf, type Round } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { dialCircleGoneAfter, type RoundGeometry } from '../round-layout';
import type { RoundView } from '../round-view';
import { TeeCircle } from '../tee/tee-circle';
import { teeMode } from '../tee/tee-gap';
import { useTee } from '../tee/use-tee';
import { useTeeCue } from '../tee/use-tee-cue';
import type { RoundPhaseName } from '../use-round-phase';
import { LiveLabel } from './live-label';

export function HoleDial({
  dial,
  art,
  round,
  view,
  geometry,
  canvasBottom,
  phase,
  makingRoom,
  momentsPassed,
  spinnable,
}: {
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  round: Round;
  view: RoundView;
  geometry: RoundGeometry;
  canvasBottom: number;
  phase: RoundPhaseName;
  makingRoom: boolean;
  momentsPassed: number;
  spinnable: boolean;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const cue = useTeeCue(phase, view.live, view.onTee, reduceMotion, theme.motion);
  const tee = useTee(teeMode(phase, cue), reduceMotion, theme.motion);
  const drag = useSwipedPage()?.drag;
  const circleStrength = useDerivedValue(() =>
    drag ? Math.max(0, 1 - Math.abs(drag.get()) / dialCircleGoneAfter) : 1,
  );
  const dialBalls = useMemo<DialBall[]>(
    () => round.balls.map((b, seat) => ({ seat, color: colorsOf(b.colorName).print })),
    [round],
  );
  const dialGeometry = useMemo(
    () => ({ cx: geometry.cx, cy: geometry.cy, radius: geometry.radius, size: geometry.ballSize }),
    [geometry],
  );
  return (
    <>
      <DialCircle
        cx={geometry.cx}
        cy={geometry.cy}
        radius={geometry.radius}
        gap={theme.round.dialGap}
        open={tee.gap}
        hidden={makingRoom}
        strength={circleStrength}
      />
      <BallDial
        ref={dial}
        art={art}
        balls={dialBalls}
        geometry={dialGeometry}
        spinnable={spinnable}
        style={{ bottom: canvasBottom }}
      />
      <TeeCircle
        x={geometry.cx}
        y={geometry.spotY}
        scale={geometry.scale}
        shown={tee.shown}
        ring={tee.ring}
      />
      <LiveBall view={view} geometry={geometry} />
      <LiveLabel
        name={view.liveName}
        live={view.live}
        onTee={view.onTee}
        waiting={phase === 'wait'}
        top={geometry.labelTop}
        landing={phase === 'landing'}
        makingRoom={makingRoom}
        momentsPassed={momentsPassed}
      />
    </>
  );
}

const LiveBall = memo(function LiveBall({
  view,
  geometry,
}: {
  view: RoundView;
  geometry: RoundGeometry;
}) {
  const copy = useCopy();
  if (!view.live || !view.liveName) return null;
  const size = geometry.ballSize;
  const label = copy.round.liveBall(view.liveName, view.onTee, view.liveStrokes, view.hole);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      pointerEvents="none"
      style={[
        styles.absolute,
        { left: geometry.cx - size / 2, top: geometry.spotY - size / 2, width: size, height: size },
      ]}
    />
  );
});

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
