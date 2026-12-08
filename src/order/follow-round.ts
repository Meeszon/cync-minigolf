import type { RoundState } from '@/round';

import type { OrderStore } from './order-store';
import { NO_STANDING, holdTable } from './table-hold';
import type { OrderRound } from './types';

interface RoundSource {
  getState(): RoundState;
  subscribe(listener: (state: RoundState, last: RoundState) => void): () => void;
}

/** From going on to the round until it ends. */
export function orderRoundOf(
  state: Pick<RoundState, 'joinStatus' | 'enteredRound' | 'round' | 'game'>,
  couponOn: boolean,
): OrderRound | null {
  const { joinStatus, enteredRound, round, game } = state;
  if (joinStatus !== 'joined' || !enteredRound || !round || !game) return null;
  if (game.status === 'ended') return null;
  return {
    hole: game.currentHole ?? round.course.holes[0].number,
    coupon: couponOn && game.coupon !== null && !game.coupon.redeemed,
  };
}

/** Keeps the order's round and table in step with the round; returns a refresh. */
export function followRound(
  order: OrderStore,
  round: RoundSource,
  couponOn: () => boolean,
): () => void {
  const followTable = () => {
    const { tableMark, setTable, setTableMark } = order.getState();
    if (!tableMark) return;
    const next = holdTable(tableMark, round.getState());
    if (next === null) setTable(null);
    else if (next !== tableMark) setTableMark(next);
  };
  const refresh = () => {
    order.getState().setRound(orderRoundOf(round.getState(), couponOn()));
    followTable();
  };

  round.subscribe((state, last) => {
    const { tableMark, setTableMark } = order.getState();
    // Join codes come back: after leaving, the same code can be another round.
    const left = last.joinCode !== null && state.joinStatus === 'idle';
    if (left && tableMark) setTableMark({ ...tableMark, ...NO_STANDING });
    refresh();
  });
  order.subscribe((state, last) => {
    if (state.tableMark !== last.tableMark) followTable();
  });
  refresh();
  return refresh;
}
