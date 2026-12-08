import { memo, useMemo, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { BallArt } from '@/components/ball';
import { BallDial, type BallDialHandle, type DialBall } from '@/components/dial/ball-dial';
import { DialCircle } from '@/components/dial/dial-circle';
import { colorsOf, type Round } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { LiveLabel } from './live-label';
import type { RoundGeometry } from './round-layout';
import type { RoundView } from './round-view';
import { TeeCircle } from './tee-circle';
import { teeMode } from './tee-gap';
import type { RoundPhaseName } from './use-round-phase';
import { useTee } from './use-tee';
import { useTeeCue } from './use-tee-cue';

/** The dial, the tee (before the round, and while each ball is awaited), and who's up. */
export function HoleDial({
  dial,
  art,
  round,
  view,
  geometry,
  canvasBottom,
  phase,
  flash,
  makingRoom,
  momentsPassed,
}: {
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  round: Round;
  view: RoundView;
  geometry: RoundGeometry;
  /** Balls only ever show above the list. */
  canvasBottom: number;
  phase: RoundPhaseName;
  flash: boolean;
  makingRoom: boolean;
  momentsPassed: number;
}) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const cue = useTeeCue(phase, view.live, view.onTee, reduceMotion, theme.motion);
  const tee = useTee(teeMode(phase, cue, flash), reduceMotion, theme.motion);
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
      />
      <BallDial
        ref={dial}
        art={art}
        balls={dialBalls}
        geometry={dialGeometry}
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
        top={geometry.labelTop}
        firstDelay={theme.motion.start.label}
        landing={phase === 'landing'}
        makingRoom={makingRoom}
        momentsPassed={momentsPassed}
      />
    </>
  );
}

/** The ball on the tee, for VoiceOver. */
const LiveBall = memo(function LiveBall({
  view,
  geometry,
}: {
  view: RoundView;
  geometry: RoundGeometry;
}) {
  if (!view.live || !view.liveName) return null;
  const size = geometry.ballSize;
  const strokes = `${view.liveStrokes} ${view.liveStrokes === 1 ? 'stroke' : 'strokes'}`;
  const label = view.onTee
    ? `${view.liveName} to putt, ${strokes} on hole ${view.hole}`
    : `${view.liveName} is up: place the ball in the white circle`;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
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
