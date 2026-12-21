import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useGlideScreen } from '@/components/motion';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveToJoin } from '@/navigation/use-leave-to-join';
import { useNextRound } from '@/navigation/use-next-round';
import { useOpenStats } from '@/navigation/use-open-stats';
import { useOrderCover } from '@/navigation/use-order-cover';
import { roundStore, useRound } from '@/round/app-round';

import type { ReturnBallsScreenProps } from './return-balls-screen';

export function useReturnBallsRoute(): RouteState<ReturnBallsScreenProps> {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const liveRound = useRound((s) => s.round);
  const liveGame = useRound((s) => s.game);
  const nextRound = useRound((s) => s.nextRound);
  const connection = useRound((s) => s.connection);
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
  const onStats = useOpenStats(glide);
  const order = useOrderCover(glide, onStats);
  const covered = unfocused || order.covered;
  const live = useMemo(() => ({ round: liveRound, game: liveGame }), [liveGame, liveRound]);
  const { shown, playNext } = useNextRound(glide, live);
  const { round, game } = shown;

  useEffect(() => {
    if (nextRound && !covered) void playNext();
  }, [connection, covered, nextRound, playNext]);

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !game) return { kind: 'loading' };
  return {
    kind: 'ready',
    glide,
    props: {
      game,
      round,
      onReturned,
      onPlayAnother: playNext,
      onOrder: order.open,
      onStats,
      covered,
    },
  };
}
