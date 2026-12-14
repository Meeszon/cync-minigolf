// Shared by the panel and the strip, so both enable the same buttons and send the same events.

import type { BallId, CourseId, GameState, Round } from '@/domain';
import type { SensorEvent } from '@/round/simulator';

interface TurnControls {
  /** Null outside a live turn or with no simulated round. */
  ball: BallId | null;
  hole: number | null;
  strokes: number;
  /** The up ball waits for its tee (or the round has not started). */
  canTee: boolean;
  canTeeOther: boolean;
  canSense: boolean;
  canHoleInOne: boolean;
  /** The ball after the live one, if it has not played this hole yet. */
  nextUp: BallId | null;
  /** The live ball's last earlier hole with strokes. */
  previous: { hole: number; strokes: number } | null;
  canToLastTurn: boolean;
  /** Empty when the control cannot send. */
  events: {
    /** The up ball on the current hole's tee (the first ball on tee 1 before the round). */
    tee: SensorEvent[];
    /** The ball after the up one: a swap while waiting, an early tee while a ball plays. */
    teeOther: SensorEvent[];
    stroke: SensorEvent[];
    holed: SensorEvent[];
    twoHolesInOne: SensorEvent[];
    /** Strokes up to the cap (at least one). */
    toCap: SensorEvent[];
  };
}

export function turnControls(
  game: GameState | null,
  round: Round | null,
  options: { simulated: boolean; ended: boolean; strokeCap: number },
): TurnControls {
  const disabled = !options.simulated || options.ended;
  const none: TurnControls = {
    ball: null,
    hole: null,
    strokes: 0,
    canTee: false,
    canTeeOther: false,
    canSense: false,
    canHoleInOne: false,
    nextUp: null,
    previous: null,
    canToLastTurn: false,
    events: { tee: [], teeOther: [], stroke: [], holed: [], twoHolesInOne: [], toCap: [] },
  };
  if (!game || !round) return none;

  const started = game.status !== 'notStarted';
  const ball = game.activeBall;
  const hole = game.currentHole;
  const holesOf = (b: BallId) => game.scores.find((s) => s.ball === b)?.holes ?? [];
  const strokes = liveStrokes(game);
  const live = !disabled && started && ball !== null && hole !== null;
  const previous =
    ball && hole !== null
      ? (holesOf(ball)
          .filter((h) => h.hole < hole && h.strokes > 0)
          .map((h) => ({ hole: h.hole, strokes: h.strokes }))
          .at(-1) ?? null)
      : null;
  const after = game.upNext[0];
  const nextUp =
    hole !== null &&
    after !== undefined &&
    (holesOf(after).find((h) => h.hole === hole)?.strokes ?? 0) === 0
      ? after
      : null;

  const turn = live ? { hole: hole!, ball: ball! } : null;
  const firstHole = round.course.holes[0]?.number;
  const teeOf = (b: BallId | undefined, on: number | null | undefined): SensorEvent[] =>
    b !== undefined && on != null ? [{ type: 'ballAtTee', hole: on, ball: b }] : [];
  const tee = disabled
    ? []
    : !started
      ? teeOf(round.balls[0]?.id, firstHole)
      : live && !game.activeOnTee
        ? teeOf(ball!, hole)
        : [];
  const teeOther = disabled
    ? []
    : !started
      ? teeOf(round.balls[1]?.id, firstHole)
      : live
        ? teeOf(after, hole)
        : [];
  const canHoleInOne = live && strokes === 0;
  return {
    ball,
    hole,
    strokes,
    canTee: tee.length > 0,
    canTeeOther: teeOther.length > 0,
    canSense: live,
    canHoleInOne,
    nextUp: live ? nextUp : null,
    previous: live ? previous : null,
    canToLastTurn: !disabled && game.status !== 'ended',
    events: {
      tee,
      teeOther,
      stroke: turn ? [{ type: 'stroke', ...turn }] : [],
      holed: turn ? [{ type: 'ballHoled', ...turn }] : [],
      twoHolesInOne:
        turn && canHoleInOne && nextUp
          ? [
              { type: 'ballHoled', ...turn },
              { type: 'ballHoled', hole: turn.hole, ball: nextUp },
            ]
          : [],
      toCap: turn
        ? Array.from({ length: Math.max(1, options.strokeCap - strokes) }, () => ({
            type: 'stroke' as const,
            ...turn,
          }))
        : [],
    },
  };
}

export function liveStrokes(game: GameState): number {
  const { activeBall: ball, currentHole: hole } = game;
  if (ball === null || hole === null) return 0;
  const score = game.scores.find((s) => s.ball === ball);
  return score?.holes.find((h) => h.hole === hole)?.strokes ?? 0;
}

/**
 * A ball put down on `course`'s tee, `card` being that course's own game: its up ball, or the first
 * ball on tee 1 of a card not started. Empty once the card has ended.
 */
export function courseTee(card: GameState, round: Round, course: CourseId): SensorEvent[] {
  const first = round.courses?.find((c) => c.id === course)?.holes[0]?.number;
  if (card.status === 'notStarted') {
    const ball = round.balls[0]?.id;
    return ball !== undefined && first !== undefined
      ? [{ type: 'ballAtTee', hole: first, ball, course }]
      : [];
  }
  const { activeBall: ball, currentHole: hole } = card;
  if (card.status !== 'playing' || ball === null || hole === null) return [];
  return [{ type: 'ballAtTee', hole, ball, course }];
}
