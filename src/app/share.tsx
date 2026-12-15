import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { useRound } from '@/round/app-round';
import { ShareScreen } from '@/screens/share/share-screen';
import { shareView } from '@/screens/share/share-view';
import { useTheme } from '@/theme/theme-provider';

/** Share, over Results (docs/screens/share.md). */
export default function ShareRoute() {
  const glide = useGlideScreen();
  const { venue } = useTheme();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const you = useRound((s) => s.claimedBall);
  const [now] = useState(() => new Date());
  const view = useMemo(
    () => (round && game ? shareView(game, round, you, venue, now) : null),
    [game, now, round, venue, you],
  );
  const onClose = useCallback(() => glide.go(-1, () => router.back()), [glide]);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!view) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <ShareScreen view={view} onClose={onClose} />
    </GlideProvider>
  );
}
