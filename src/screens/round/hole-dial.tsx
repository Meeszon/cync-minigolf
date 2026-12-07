import { memo, useMemo, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BallArt } from '@/components/ball';
import { BallDial, type BallDialHandle, type DialBall } from '@/components/dial/ball-dial';
import { DialCircle } from '@/components/dial/dial-circle';
import { colorsOf, type Round } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { LiveLabel } from './live-label';
import type { RoundGeometry } from './round-layout';
import type { RoundView } from './round-view';
import { TeeCircle } from './tee-circle';
import type { RoundPhaseName } from './use-round-phase';

/**
 * The dial: its circle, the balls, the tee before the round, and the live player's name under the
 * ball on the tee.
 */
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
  /** Balls only ever show above the list; the canvas stops at the hole block's bottom. */
  canvasBottom: number;
  phase: RoundPhaseName;
  flash: boolean;
  /** A hole in one plays: the dial line and the name make room until the turn passes. */
  makingRoom: boolean;
  momentsPassed: number;
}) {
  const theme = useTheme();
  // The seats and colours are fixed for a round.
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
        gap={phase === 'live' ? 0 : theme.round.dialGap}
        hidden={makingRoom}
      />
      <BallDial
        ref={dial}
        art={art}
        balls={dialBalls}
        geometry={dialGeometry}
        style={{ bottom: canvasBottom }}
      />
      {phase !== 'live' ? (
        <TeeCircle x={geometry.cx} y={geometry.spotY} scale={geometry.scale} landing={flash} />
      ) : null}
      <LiveBall view={view} geometry={geometry} />
      <LiveLabel
        name={view.liveName}
        live={view.live}
        top={geometry.labelTop}
        firstDelay={theme.motion.start.label}
        landing={phase === 'landing'}
        makingRoom={makingRoom}
        momentsPassed={momentsPassed}
      />
    </>
  );
}

/** What VoiceOver reads for the ball on the tee. */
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
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${view.liveName} to putt, ${strokes} on hole ${view.hole}`}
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
