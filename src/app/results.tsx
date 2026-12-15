import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { useLeaveToJoin } from '@/navigation/use-leave-to-join';
import { roundStore, useRound } from '@/round/app-round';
import { ResultsScreen } from '@/screens/results/results-screen';

/** Results (docs/screens/results.md). */
export default function ResultsRoute() {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const you = useRound((s) => s.claimedBall);
  const field = useRound((s) => s.scoreField);

  useEffect(() => {
    void roundStore.getState().loadScoreField();
  }, [round]);

  const leaveRound = useCallback(() => void roundStore.getState().leave(), []);
  const leaveToJoin = useLeaveToJoin(glide, leaveRound);
  const ballsReturned = game?.ballsReturned ?? false;
  // Return balls is only for while the balls are still out.
  const onHome = useCallback(() => {
    if (ballsReturned) leaveToJoin();
    else glide.go(1, () => router.push('/return-balls'));
  }, [ballsReturned, glide, leaveToJoin]);
  const onShare = useCallback(() => glide.go(1, () => router.push('/share')), [glide]);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !game) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <ResultsScreen
        game={game}
        round={round}
        you={you}
        field={field}
        onHome={onHome}
        onShare={onShare}
      />
    </GlideProvider>
  );
}
