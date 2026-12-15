import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { pageCentre } from '@/navigation/page-centre';
import { setScoresShown } from '@/navigation/round-page';
import { useOrderCover } from '@/navigation/use-order-cover';
import { useOrder } from '@/order/app-order';
import { useRound } from '@/round/app-round';
import { StatsScreen } from '@/screens/stats/stats-screen';
import { statsHistory } from '@/screens/stats/stats-view';
import { useStats, useVenueHistory } from '@/stats/app-stats';
import { useVenueStore } from '@/venue/venue-store';

/** Course stats (docs/screens/stats.md), over Join, Return balls or the round before it starts. */
export default function StatsRoute() {
  const glide = useGlideScreen();
  const venueId = useVenueStore((s) => s.venueId);
  const phoneRounds = useStats((s) => s.phoneRounds);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const enteredRound = useRound((s) => s.enteredRound);
  const couponWaits = useOrder((s) => s.round?.coupon ?? false);
  const order = useOrderCover(glide);
  const [now] = useState(Date.now);
  const venueRounds = useVenueHistory(venueId, now);

  const history = useMemo(
    () => venueRounds && statsHistory(venueRounds, venueId, now, phoneRounds),
    [now, phoneRounds, venueId, venueRounds],
  );
  const centre = useMemo(
    () => pageCentre({ round, game, enteredRound }),
    [enteredRound, game, round],
  );
  const onBack = useCallback(
    () =>
      glide.go(-1, () => {
        setScoresShown(false);
        if (router.canGoBack()) router.back();
        else router.replace('/');
      }),
    [glide],
  );

  return (
    <GlideProvider value={glide}>
      <StatsScreen
        history={history}
        now={now}
        centre={centre}
        onBack={onBack}
        onOrder={order.open}
        orderBadge={couponWaits}
      />
    </GlideProvider>
  );
}
