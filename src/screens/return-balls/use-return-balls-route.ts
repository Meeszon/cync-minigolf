import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useGlideScreen } from '@/components/motion';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveToJoin } from '@/navigation/use-leave-to-join';
import { useOpenStats } from '@/navigation/use-open-stats';
import { useOrderCover } from '@/navigation/use-order-cover';
import { roundStore, useRound } from '@/round/app-round';

import type { ReturnBallsScreenProps } from './return-balls-screen';

/** Return balls (docs/screens/return-balls.md). */
export function useReturnBallsRoute(): RouteState<ReturnBallsScreenProps> {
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
  const onStats = useOpenStats(glide);
  const order = useOrderCover(glide, onStats);

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !game) return { kind: 'loading' };
  return {
    kind: 'ready',
    glide,
    props: {
      game,
      round,
      onReturned,
      onOrder: order.open,
      onStats,
      covered: unfocused || order.covered,
    },
  };
}
