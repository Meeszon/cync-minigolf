import type { RoundState } from '@/round';

import type { OrderStore } from './order-store';
import { NO_STANDING, holdTable } from './table-hold';
import type { OrderCoupon, OrderRound } from './types';

interface RoundSource {
  getState(): RoundState;
  subscribe(listener: (state: RoundState, last: RoundState) => void): () => void;
}

function orderRoundOf(
  state: Pick<RoundState, 'joinStatus' | 'enteredRound' | 'round' | 'game'>,
): OrderRound | null {
  const { joinStatus, enteredRound, round, game } = state;
  if (joinStatus !== 'joined' || !enteredRound || !round || !game) return null;
  if (game.status === 'ended') return null;
  return { hole: game.currentHole ?? round.course.holes[0].number };
}

function couponOf(
  state: Pick<RoundState, 'joinStatus' | 'joinCode' | 'game'>,
  kept: OrderCoupon | null,
  couponOn: boolean,
): OrderCoupon | null {
  if (!couponOn) return null;
  const { joinStatus, joinCode, game } = state;
  if (joinStatus !== 'joined' || !joinCode || !game) return kept;
  if (kept && !game.coupons.some((c) => c.id === kept.id)) return kept;
  const waiting = game.coupons.find((c) => !c.redeemed);
  return waiting ? { id: waiting.id, joinCode } : null;
}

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
    const state = round.getState();
    const { setRound, setCoupon, coupon } = order.getState();
    setRound(orderRoundOf(state));
    setCoupon(couponOf(state, coupon, couponOn()));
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
