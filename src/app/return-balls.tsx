import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { orderFrom } from '@/screens/order/order-route';
import { ReturnBallsScreen } from '@/screens/return-balls/return-balls-screen';
import { useLeaveToJoin } from '@/screens/use-leave-to-join';

/** Return balls (docs/screens/return-balls.md). */
export default function ReturnBallsRoute() {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const leaveRound = useCallback(() => void roundStore.getState().leave(), []);
  const onOrder = useCallback(
    () => glide.go(-1, () => router.push(orderFrom('returnBalls'))),
    [glide],
  );
  // By focus event, not useIsFocused: the glide must have taken the same event first.
  const [covered, setCovered] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setCovered(false);
      return () => setCovered(true);
    }, []),
  );
  const onReturned = useLeaveToJoin(glide, leaveRound);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <ReturnBallsScreen
        game={game}
        round={round}
        onReturned={onReturned}
        onOrder={onOrder}
        covered={covered}
      />
    </GlideProvider>
  );
}
