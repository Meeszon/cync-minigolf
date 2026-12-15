import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { groupRows } from '@/components/group/group-rows';
import { useGlideScreen } from '@/components/motion';
import type { BallId } from '@/domain';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { roundStore, useRound } from '@/round/app-round';

import type { GroupRoundScreenProps } from './group-round-screen';

/** Your group during the round (docs/screens/group-in-round.md). */
export function useGroupRoute(): RouteState<GroupRoundScreenProps> {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const players = useRound((s) => s.game?.players);
  const claimedBall = useRound((s) => s.claimedBall);

  const rows = useMemo(
    () => (round && players ? groupRows(round.balls, players, claimedBall) : []),
    [claimedBall, players, round],
  );
  const nameBall = useCallback(
    (ball: BallId, name: string) => roundStore.getState().nameBall(ball, name),
    [],
  );
  const onClose = useCallback(
    () =>
      glide.go(-1, () => {
        if (router.canGoBack()) router.back();
        else router.replace('/round');
      }),
    [glide],
  );

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !players) return { kind: 'loading' };
  return { kind: 'ready', glide, props: { rows, nameBall, onClose } };
}
