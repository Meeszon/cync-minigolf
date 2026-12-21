import type { RoundStore } from '@/round/round-store';

import { seatToTake } from '../strip-plan';

export async function takeSeat(rounds: RoundStore): Promise<boolean> {
  const { game, claimedBall } = rounds.getState();
  const ball = game && seatToTake(game.players, claimedBall);
  if (!ball) return false;
  if (!claimedBall && !(await rounds.getState().claimBall(ball)).ok) return false;
  await rounds.getState().setEnteredRound(true);
  return true;
}
