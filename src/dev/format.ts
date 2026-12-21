import type { GameState, HoleScore, RoundEvent } from '@/domain';

export function formatVsPar(vsPar: number): string {
  if (vsPar === 0) return 'E';
  return vsPar > 0 ? `+${vsPar}` : `${vsPar}`;
}

export function formatHole(hole: HoleScore): string {
  if (hole.strokes === 0) return hole.finish ? '0>' : '.';
  const mark = hole.holeInOne
    ? '*'
    : hole.finish === 'left'
      ? '>'
      : hole.finish === null
        ? '~'
        : '';
  return `${hole.strokes}${mark}${hole.fixed ? '!' : ''}`;
}

export function nameOf(game: GameState, ball: string | null): string {
  if (ball === null) return '–';
  return game.players.find((p) => p.ball === ball)?.name ?? ball;
}

export function couponCount({ waiting, redeemed }: { waiting: number; redeemed: number }): string {
  return `${waiting} waiting · ${redeemed} redeemed`;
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
      return `#${event.seq} ${event.coupons.length} coupon(s) redeemed`;
    case 'nextRoundStarted':
      return `#${event.seq} next round ${event.round} started`;
  }
}
