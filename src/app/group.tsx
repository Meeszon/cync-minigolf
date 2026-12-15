import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { groupRows } from '@/components/group/group-rows';
import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import type { BallId } from '@/domain';
import { BackToJoin } from '@/navigation/back-to-join';
import { roundStore, useRound } from '@/round/app-round';
import { GroupRoundScreen } from '@/screens/your-group/group-round-screen';

/** Your group during the round (docs/screens/group-in-round.md). */
export default function GroupRoute() {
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

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !players) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <GroupRoundScreen rows={rows} nameBall={nameBall} onClose={onClose} />
    </GlideProvider>
  );
}
