import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { useLeaveToJoin } from '@/navigation/use-leave-to-join';
import { useOrderCover } from '@/navigation/use-order-cover';
import { roundStore, useRound } from '@/round/app-round';
import { ReturnBallsScreen } from '@/screens/return-balls/return-balls-screen';
import { useTheme } from '@/theme/theme-provider';

/** Return balls (docs/screens/return-balls.md). */
export default function ReturnBallsRoute() {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const leaveRound = useCallback(() => void roundStore.getState().leave(), []);
  // By focus event, not useIsFocused: the glide must have taken the same event first.
  const [unfocused, setUnfocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setUnfocused(false);
      return () => setUnfocused(true);
    }, []),
  );
  const onReturned = useLeaveToJoin(glide, leaveRound);
  const statsOn = useTheme().venue.features.stats;
  const openStats = useCallback(() => glide.go(1, () => router.push('/stats')), [glide]);
  const order = useOrderCover(glide, statsOn ? openStats : undefined);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <ReturnBallsScreen
        game={game}
        round={round}
        onReturned={onReturned}
        onOrder={order.open}
        onStats={statsOn ? openStats : undefined}
        covered={unfocused || order.covered}
      />
    </GlideProvider>
  );
}
