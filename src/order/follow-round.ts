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

function couponsOf(
  state: Pick<RoundState, 'joinStatus' | 'round' | 'game'>,
  kept: readonly OrderCoupon[],
  couponOn: boolean,
): readonly OrderCoupon[] {
  if (!couponOn) return [];
  const { joinStatus, round, game } = state;
  if (joinStatus !== 'joined' || !round || !game) return kept;
  const earlier = kept.filter((coupon) => !game.coupons.some((c) => c.id === coupon.id));
  const waiting = game.coupons
    .filter((c) => !c.redeemed)
    .map((c) => ({
      id: c.id,
      roundId: round.id,
      colorName: round.balls.find((b) => b.id === c.ball)?.colorName,
    }));
  return [...earlier, ...waiting];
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
    const { setRound, setCoupons, coupons } = order.getState();
    setRound(orderRoundOf(state));
    setCoupons(couponsOf(state, coupons, couponOn()));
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
