import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import type { NavCentre } from '@/components/nav/bottom-nav';
import { useOrder } from '@/order/app-order';
import { useRound } from '@/round/app-round';
import { useOrderCover } from '@/screens/order/use-order-cover';
import { returnBallsView } from '@/screens/return-balls/return-balls-view';
import { StatsScreen } from '@/screens/stats/stats-screen';
import { statsHistory } from '@/screens/stats/stats-view';
import { useStats } from '@/stats/app-stats';
import { useVenueStore } from '@/venue/venue-store';

/** Course stats (docs/screens/stats.md), over Join or Return balls. */
export default function StatsRoute() {
  const glide = useGlideScreen();
  const { from } = useLocalSearchParams<{ from?: 'returnBalls' }>();
  const venueId = useVenueStore((s) => s.venueId);
  const phoneRounds = useStats((s) => s.phoneRounds);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const couponWaits = useOrder((s) => s.round?.coupon ?? false);
  const order = useOrderCover(glide);
  const [now] = useState(Date.now);

  const history = useMemo(
    () => statsHistory(venueId, now, phoneRounds),
    [now, phoneRounds, venueId],
  );
  const centre = useMemo<NavCentre>(
    () =>
      from === 'returnBalls' && round && game
        ? { kind: 'roundOver', label: returnBallsView(game, round).navLabel }
        : { kind: 'join' },
    [from, game, round],
  );
  const onBack = useCallback(
    () =>
      glide.go(-1, () => {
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
