import { useCallback } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { orderStore } from '@/order/app-order';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { orderFrom } from '@/screens/order/order-route';
import { roundKey } from '@/screens/round/round-key';
import { RoundScreen } from '@/screens/round/round-screen';
import { useRoundCover } from '@/screens/round/use-round-cover';
import { useRoundExit } from '@/screens/round/use-round-exit';

/** Round not started and In round (docs/screens/in-round.md). */
export default function RoundRoute() {
  const glide = useGlideScreen();
  const { focused, covered, open } = useRoundCover(glide);
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const you = useRound((s) => s.claimedBall);
  const { onFixingChange, onMomentChange } = useRoundExit({
    ended: game?.status === 'ended',
    focused,
    glide,
  });
  const onGroup = useCallback(() => open(1, '/group'), [open]);
  const onOrder = useCallback(() => open(-1, orderFrom('round')), [open]);
  const onOrderDrink = useCallback(() => {
    orderStore.getState().setCategory('drinks');
    onOrder();
  }, [onOrder]);
  const onFix = useCallback(
    (fix: { hole: number; ball: string; strokes: number }) =>
      roundStore.getState().fixScore(fix.hole, fix.ball, fix.strokes),
    [],
  );

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <RoundScreen
        key={roundKey(round)}
        game={game}
        round={round}
        onGroup={onGroup}
        onOrder={onOrder}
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
