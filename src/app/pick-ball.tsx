import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { DevLink } from '@/dev/dev-link';
import type { BallId } from '@/domain';
import { roundStore, useRound } from '@/round/app-round';
import { seatsFor } from '@/screens/pick-ball/pick-flow';
import { BackToJoin } from '@/screens/back-to-join';
import { PickBallScreen } from '@/screens/pick-ball/pick-ball-screen';

/**
 * Pick your ball → Your name. Back from Pick your ball leaves the round (Join a round again);
 * Continue on Your name goes on to Your group.
 */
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

  const claimBall = useCallback((ball: BallId) => roundStore.getState().claimBall(ball), []);
  const releaseBall = useCallback((ball: BallId) => roundStore.getState().releaseBall(ball), []);
  const nameBall = useCallback(
    (ball: BallId, name: string) => roundStore.getState().nameBall(ball, name),
    [],
  );
  // Back leaves the round. Join a round is still mounted under this screen, so going back to it
  // is instant: its content glides in at once. The round is left once this screen has gone (so
  // it does not first change into an empty screen on the way out).
  const leaving = useRef(false);
  const onLeave = useCallback(
    () =>
      glide.go(-1, () => {
        leaving.current = true;
        router.dismissTo('/');
      }),
    [glide],
  );
  useEffect(
    () => () => {
      if (leaving.current) void roundStore.getState().leave();
    },
    [],
  );
  const onNamed = useCallback(() => glide.go(1, () => router.push('/your-group')), [glide]);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !players) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <PickBallScreen
        seats={seats}
        players={players}
        claimBall={claimBall}
        releaseBall={releaseBall}
        nameBall={nameBall}
        onLeave={onLeave}
        onNamed={onNamed}
      />
      <DevLink />
    </GlideProvider>
  );
}
