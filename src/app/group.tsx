import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { DevLink } from '@/dev/dev-link';
import type { BallId } from '@/domain';
import { roundStore, useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { groupRows } from '@/screens/your-group/group-flow';
import { GroupRoundScreen } from '@/screens/your-group/group-round-screen';

/**
 * Your group during the round (docs/screens/group-in-round.md): a page pushed over the round's
 * screen from its group button, with the Glide. × and Back to the round glide back down to it;
 * the round goes on underneath meanwhile.
 */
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
  if (!round || !players) return <Screen>{null}</Screen>;

  return (
    <GlideProvider value={glide}>
      <GroupRoundScreen rows={rows} nameBall={nameBall} onClose={onClose} />
      <DevLink />
    </GlideProvider>
  );
}
