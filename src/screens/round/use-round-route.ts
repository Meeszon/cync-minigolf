import { useCallback } from 'react';

import { useGlideScreen } from '@/components/motion';
import { couponLanding } from '@/navigation/coupon-landing';
import { roundKey } from '@/navigation/round-key';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useOrderCover } from '@/navigation/use-order-cover';
import { orderStore, useOrder } from '@/order/app-order';
import { couponCategory, menuOf } from '@/order/menu';
import { roundStore, useRound } from '@/round/app-round';
import { useTheme } from '@/theme/theme-provider';

import type { RoundScreenProps } from './round-screen';
import { useRoundCover } from './use-round-cover';
import { useRoundExit } from './use-round-exit';

export function useRoundRoute(): RouteState<RoundScreenProps> {
  const glide = useGlideScreen();
  const cover = useRoundCover(glide);
  const { open } = cover;
  const statsOn = useTheme().venue.features.stats;
  const onStats = useCallback(() => open(1, '/stats'), [open]);
  const order = useOrderCover(glide, statsOn ? onStats : undefined);
  const covered = cover.covered || order.covered;
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const you = useRound((s) => s.claimedBall);
  const reconnecting = useRound((s) => s.connection === 'reconnecting');
  const couponWaits = useOrder((s) => s.coupons.length > 0);
  const { onFixingChange, onMomentChange } = useRoundExit({
    ended: game?.status === 'ended',
    focused: cover.focused && !order.covered,
    glide,
  });
  const onGroup = useCallback(() => open(1, '/group'), [open]);
  const onOrder = order.open;
  const onOrderDrink = useCallback(() => {
    const { menu, setCategory } = orderStore.getState();
    const category = couponCategory(menuOf({ menu }));
    if (category) setCategory(category);
    couponLanding.finish();
    onOrder();
  }, [onOrder]);
  const onFix = useCallback(
    (fix: { hole: number; ball: string; strokes: number }) =>
      roundStore.getState().fixScore(fix.hole, fix.ball, fix.strokes),
    [],
  );

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !game) return { kind: 'loading' };
  return {
    kind: 'ready',
    glide,
    key: roundKey(round),
    props: {
      game,
      round,
      onGroup,
      onOrder,
      onStats: statsOn ? onStats : undefined,
      onOrderDrink,
      strokeCap,
      onFix,
      onFixingChange,
      onMomentChange,
      covered,
      couponWaits,
      you,
      reconnecting,
    },
  };
}
