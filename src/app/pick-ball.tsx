import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { groupRows } from '@/components/group/group-rows';
import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import type { BallId } from '@/domain';
import { BackToJoin } from '@/navigation/back-to-join';
import { roundStore, useRound } from '@/round/app-round';
import { seatsFor } from '@/screens/pick-ball/pick-flow';
import { PickBallScreen } from '@/screens/pick-ball/pick-ball-screen';
import { pickBallBack } from '@/screens/pick-course/course-flow';
import { useVenue } from '@/theme/theme-provider';

/** Pick your ball, Your name and Your group, as one screen. */
export default function PickBallRoute() {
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
  // The round is left only once this screen has gone, so it never shows empty on the way out.
  const leaving = useRef(false);
  const backTo = pickBallBack(useVenue());
  const onLeave = useCallback(
    () =>
      glide.go(-1, () => {
        if (backTo === 'course') {
          router.dismissTo('/pick-course');
          return;
        }
        leaving.current = true;
        router.dismissTo('/');
      }),
    [backTo, glide],
  );
  useEffect(
    () => () => {
      if (leaving.current) void roundStore.getState().leave();
    },
    [],
  );
  const onJoin = useCallback(
    () =>
      glide.go(1, () => {
        void roundStore.getState().setEnteredRound(true);
        router.push('/round');
      }),
    [glide],
  );

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !players) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <PickBallScreen
        seats={seats}
        players={players}
        group={group}
        claimBall={claimBall}
        releaseBall={releaseBall}
        nameBall={nameBall}
        onLeave={onLeave}
        onJoin={onJoin}
      />
    </GlideProvider>
  );
}
