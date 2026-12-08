import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { orderStore } from '@/order/app-order';
import { tableFrom } from '@/order/table-code';
import { roundStore, useRound } from '@/round/app-round';
import { openJoinedRound } from '@/screens/open-joined-round';
import { couponPrint, orderCentre, orderExit } from '@/screens/order/order-route';
import { OrderScreen } from '@/screens/order/order-screen';
import { useLeaveToJoin } from '@/screens/use-leave-to-join';

/** Order, over the screen it was opened from (docs/screens/order.md). */
export default function OrderRoute() {
  const glide = useGlideScreen();
  const navigation = useNavigation();
  const { from, table } = useLocalSearchParams<{ from?: string; table?: string }>();
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const enteredRound = useRound((s) => s.enteredRound);

  // Cleared once used, so the same code scanned again sets its table again.
  useEffect(() => {
    if (!table) return;
    const found = tableFrom(table);
    if (found !== null) orderStore.getState().setTable(found);
    router.setParams({ table: undefined });
  }, [table]);

  const leaveRound = useCallback(() => void roundStore.getState().leave(), []);
  const leaveToJoin = useLeaveToJoin(glide, leaveRound);
  const closing = useRef(false);
  const onBack = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const { joinStatus, game: now } = roundStore.getState();
    const stack = navigation.getState();
    const exit = orderExit({
      under: stack?.routes[stack.index - 1]?.name,
      status: joinStatus,
      ballsReturned: now?.ballsReturned ?? false,
    });
    if (exit === 'leave') leaveToJoin();
    // Two screens open at once, and a glide brings in only one.
    else if (exit === 'enter') openJoinedRound(router.replace);
    else glide.go(1, () => (exit === 'join' ? router.dismissTo('/') : router.back()));
  }, [glide, leaveToJoin, navigation]);

  const centre = useMemo(
    () => orderCentre({ round, game, enteredRound }, from),
    [enteredRound, from, game, round],
  );

  return (
    <GlideProvider value={glide}>
      <OrderScreen centre={centre} onBack={onBack} couponPrint={couponPrint(round, game)} />
    </GlideProvider>
  );
}
