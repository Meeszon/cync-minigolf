import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { useGlideScreen } from '@/components/motion';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveToJoin } from '@/navigation/use-leave-to-join';
import { roundStore, useRound } from '@/round/app-round';

import type { ResultsScreenProps } from './results-screen';

/** Results (docs/screens/results.md). */
export function useResultsRoute(): RouteState<ResultsScreenProps> {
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

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !game) return { kind: 'loading' };
  return { kind: 'ready', glide, props: { game, round, you, field, onHome, onShare } };
}
