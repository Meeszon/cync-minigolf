// DEV TOOL: what the hand-made sensor controls can do for the turn on now. Shared by the dev panel
// and the dev strip, so both enable the same buttons and send the same events.

import type { BallId, GameState, Round } from '@/domain';
import type { SensorEvent } from '@/round/simulator';

export interface TurnControls {
  /** The live ball and its hole, or null before the round, after it, or with no simulated round. */
  ball: BallId | null;
  hole: number | null;
  /** The live ball's strokes on its hole so far. */
  strokes: number;
  /** Ball on tee 1: the round has not started. */
  canTee: boolean;
  /** Stroke, Holed, Strokes to the cap: there is a live ball. */
  canSense: boolean;
  /** Hole in one: a live ball with no strokes yet. */
  canHoleInOne: boolean;
  /** Two holes in one: the ball after the live one, if it has not played this hole yet. */
  nextUp: BallId | null;
  /** The live ball's last earlier hole with strokes (Fix last hole +1), or null. */
  previous: { hole: number; strokes: number } | null;
  /** To the last turn: the round is not over. */
  canToLastTurn: boolean;
  /** The events each control sends (empty when it cannot). */
  events: {
    tee: SensorEvent[];
    stroke: SensorEvent[];
    holed: SensorEvent[];
    twoHolesInOne: SensorEvent[];
    /** Strokes up to the cap (at least one). */
    toCap: SensorEvent[];
  };
}

/**
 * The controls for the turn on now. `simulated` is false without a simulated round to send to;
 * `ended` is true once the simulator has ended it.
 */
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
    canSense: false,
    canHoleInOne: false,
    nextUp: null,
    previous: null,
    canToLastTurn: false,
    events: { tee: [], stroke: [], holed: [], twoHolesInOne: [], toCap: [] },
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
  const tee: SensorEvent[] =
    !disabled && !started && round.balls[0] && round.course.holes[0]
      ? [{ type: 'ballAtTee', hole: round.course.holes[0].number, ball: round.balls[0].id }]
      : [];
  const canHoleInOne = live && strokes === 0;
  return {
    ball,
    hole,
    strokes,
    canTee: tee.length > 0,
    canSense: live,
    canHoleInOne,
    nextUp: live ? nextUp : null,
    previous: live ? previous : null,
    canToLastTurn: !disabled && game.status !== 'ended',
    events: {
      tee,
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

/** The live ball's strokes on its hole so far (0 with no live ball). */
export function liveStrokes(game: GameState): number {
  const { activeBall: ball, currentHole: hole } = game;
  if (ball === null || hole === null) return 0;
  const score = game.scores.find((s) => s.ball === ball);
  return score?.holes.find((h) => h.hole === hole)?.strokes ?? 0;
}
