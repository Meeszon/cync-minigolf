import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { groupRows } from '@/components/group/group-rows';
import { useGlideScreen } from '@/components/motion';
import type { BallId } from '@/domain';
import { pickBallBack } from '@/navigation/course-flow';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveOnExit } from '@/navigation/use-leave-on-exit';
import { roundStore, useRound } from '@/round/app-round';
import { useVenue } from '@/theme/theme-provider';

import type { PickBallScreenProps } from './pick-ball-screen';
import { seatsFor } from './pick-ball-view';

export function usePickBallRoute(): RouteState<PickBallScreenProps> {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const players = useRound((s) => s.game?.players);
  const claimedBall = useRound((s) => s.claimedBall);

  const seats = useMemo(
    () => (round && players ? seatsFor(round.balls, players, claimedBall) : []),
    [claimedBall, players, round],
  );
  const group = useMemo(
    () => (round && players ? groupRows(round.balls, players, claimedBall) : []),
    [claimedBall, players, round],
  );

  const claimBall = useCallback((ball: BallId) => roundStore.getState().claimBall(ball), []);
  const releaseBall = useCallback((ball: BallId) => roundStore.getState().releaseBall(ball), []);
  const nameBall = useCallback(
    (ball: BallId, name: string) => roundStore.getState().nameBall(ball, name),
    [],
  );
  const leaveOnExit = useLeaveOnExit();
  const backTo = pickBallBack(useVenue());
  const onLeave = useCallback(
    () =>
      glide.go(-1, () => {
        if (backTo === 'course') {
          router.dismissTo('/pick-course');
          return;
        }
        leaveOnExit();
        router.dismissTo('/');
      }),
    [backTo, glide, leaveOnExit],
  );
  const onJoin = useCallback(
    () =>
      glide.go(1, () => {
        void roundStore.getState().setEnteredRound(true);
        router.push('/round');
      }),
    [glide],
  );

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !players) return { kind: 'loading' };
  return {
    kind: 'ready',
    glide,
    props: {
      seats,
      players,
      group,
      claimBall,
      releaseBall,
      nameBall,
      backLeavesRound: backTo === 'leave',
      onLeave,
      onJoin,
    },
  };
}
