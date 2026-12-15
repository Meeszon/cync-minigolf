import { useCallback } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { orderStore } from '@/order/app-order';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { couponLanding } from '@/screens/order/coupon-landing';
import { useOrderCover } from '@/screens/order/use-order-cover';
import { roundKey } from '@/screens/round/round-key';
import { RoundScreen } from '@/screens/round/round-screen';
import { useRoundCover } from '@/screens/round/use-round-cover';
import { useRoundExit } from '@/screens/round/use-round-exit';
import { useTheme } from '@/theme/theme-provider';

/** Round not started and In round (docs/screens/in-round.md). */
export default function RoundRoute() {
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
  const { onFixingChange, onMomentChange } = useRoundExit({
    ended: game?.status === 'ended',
    focused: cover.focused && !order.covered,
    glide,
  });
  const onGroup = useCallback(() => open(1, '/group'), [open]);
  const onOrder = order.open;
  const onOrderDrink = useCallback(() => {
    orderStore.getState().setCategory('drinks');
    couponLanding.finish();
    onOrder();
  }, [onOrder]);
  const onFix = useCallback(
    (fix: { hole: number; ball: string; strokes: number }) =>
      roundStore.getState().fixScore(fix.hole, fix.ball, fix.strokes),
    [],
  );

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <RoundScreen
        key={roundKey(round)}
        game={game}
        round={round}
        onGroup={onGroup}
        onOrder={onOrder}
        onStats={statsOn ? onStats : undefined}
        onOrderDrink={onOrderDrink}
        strokeCap={strokeCap}
        onFix={onFix}
        onFixingChange={onFixingChange}
        onMomentChange={onMomentChange}
        covered={covered}
        you={you}
      />
    </GlideProvider>
  );
}
