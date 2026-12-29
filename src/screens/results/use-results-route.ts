import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useGlideScreen } from '@/components/motion';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveToJoin } from '@/navigation/use-leave-to-join';
import { useNextRound } from '@/navigation/use-next-round';
import { roundStore, useRound } from '@/round/app-round';

import type { ResultsScreenProps } from './results-screen';
import { homeTarget } from './results-view';

export function useResultsRoute(): RouteState<ResultsScreenProps> {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const liveRound = useRound((s) => s.round);
  const liveGame = useRound((s) => s.game);
  const you = useRound((s) => s.claimedBall);
  const field = useRound((s) => s.scoreField);
  const nextRound = useRound((s) => s.nextRound);

  const [fieldFailed, setFieldFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!liveRound) return;
    void roundStore
      .getState()
      .loadScoreField()
      .then(() => {
        const { round, scoreField } = roundStore.getState();
        if (round === liveRound) setFieldFailed(scoreField === null);
      });
  }, [liveRound, tries]);
  const onRetryField = useCallback(() => {
    setFieldFailed(false);
    setTries((n) => n + 1);
  }, []);

  const live = useMemo(
    () => ({ round: liveRound, game: liveGame, you, field }),
    [field, liveGame, liveRound, you],
  );
  const { shown, playNext } = useNextRound(glide, live);
  const leaveRound = useCallback(() => void roundStore.getState().leave(), []);
  const leaveToJoin = useLeaveToJoin(glide, leaveRound);
  const target = liveGame ? homeTarget(liveGame, nextRound) : 'returnBalls';
  const onHome = useCallback(() => {
    const toReturnBalls = () => glide.go(1, () => router.push('/return-balls'));
    if (target === 'join') leaveToJoin();
    else if (target === 'returnBalls') toReturnBalls();
    else
      void playNext().then((result) => {
        if (!result.ok) toReturnBalls();
      });
  }, [glide, leaveToJoin, playNext, target]);
  const onShare = useCallback(() => glide.go(1, () => router.push('/share')), [glide]);

  const { round, game } = shown;
  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !game) return { kind: 'loading' };
  return {
    kind: 'ready',
    glide,
    props: {
      game,
      round,
      you: shown.you,
      field: shown.field,
      fieldFailed,
      onRetryField,
      onHome,
      onShare,
    },
  };
}
