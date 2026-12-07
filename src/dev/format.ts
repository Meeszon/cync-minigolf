// Plain-text formatting for the dev panel's debug readout.

import type { GameState, HoleScore, RoundEvent } from '@/domain';

/** "E", "+3" or "-2". */
export function formatVsPar(vsPar: number): string {
  if (vsPar === 0) return 'E';
  return vsPar > 0 ? `+${vsPar}` : `${vsPar}`;
}

/**
 * One hole as a short cell: the strokes, then a mark. `*` hole in one, `c` capped, `>` left
 * unfinished, `!` fixed, `~` still playing. `.` for a hole not reached.
 */
export function formatHole(hole: HoleScore): string {
  if (hole.strokes === 0) return hole.finish ? '0>' : '.';
  const mark = hole.holeInOne
    ? '*'
    : hole.finish === 'capped'
      ? 'c'
      : hole.finish === 'left'
        ? '>'
        : hole.finish === null
          ? '~'
          : '';
  return `${hole.strokes}${mark}${hole.fixed ? '!' : ''}`;
}

/** The ball's name in the game state, or the id. */
export function nameOf(game: GameState, ball: string | null): string {
  if (ball === null) return '–';
  return game.players.find((p) => p.ball === ball)?.name ?? ball;
}

export function formatEvent(event: RoundEvent, game: GameState | null): string {
  const who = 'ball' in event ? (game ? nameOf(game, event.ball) : event.ball) : '';
  switch (event.type) {
    case 'ballAtTee':
      return `#${event.seq} ${who} at tee ${event.hole}`;
    case 'stroke':
      return `#${event.seq} ${who} stroke on ${event.hole}`;
    case 'ballHoled':
      return `#${event.seq} ${who} holed ${event.hole}`;
    case 'scoreFixed':
      return `#${event.seq} ${who} fixed to ${event.strokes} on ${event.hole}`;
    case 'playerJoined':
      return `#${event.seq} ${event.ball} claimed`;
    case 'playerReleased':
      return `#${event.seq} ${event.ball} released`;
    case 'playerNamed':
      return `#${event.seq} ${event.ball} named "${event.name}"`;
    case 'roundEnded':
      return `#${event.seq} round ended`;
    case 'couponRedeemed':
      return `#${event.seq} coupon redeemed`;
  }
}
