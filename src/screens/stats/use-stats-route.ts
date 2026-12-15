import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useGlideScreen } from '@/components/motion';
import { pageCentre } from '@/navigation/page-centre';
import { setScoresShown } from '@/navigation/round-page';
import type { RouteState } from '@/navigation/route-state';
import { useOrderCover } from '@/navigation/use-order-cover';
import { useOrder } from '@/order/app-order';
import { useRound } from '@/round/app-round';
import { useStats, useVenueHistory } from '@/stats/app-stats';
import { useVenueFeatures } from '@/venue/use-venue-features';
import { useVenueStore } from '@/venue/venue-store';

import type { StatsScreenProps } from './stats-screen';
import { statsHistory } from './stats-view';
import { useStatsCourse } from './use-stats-course';

/** Course stats (docs/screens/stats.md), over Join, Return balls or the round before it starts. */
export function useStatsRoute(): RouteState<StatsScreenProps> {
  const glide = useGlideScreen();
  const statsOn = useVenueFeatures().stats;
  const venueId = useVenueStore((s) => s.venueId);
  const phoneRounds = useStats((s) => s.phoneRounds);
  const round = useRound((s) => s.round);
  const game = useRound((s) => s.game);
  const enteredRound = useRound((s) => s.enteredRound);
  const couponWaits = useOrder((s) => s.round?.coupon ?? false);
  const order = useOrderCover(glide);
  const { course, courses, onPick } = useStatsCourse();
  const [now] = useState(Date.now);
  const venue = useVenueHistory(venueId, now);
  const venueRounds = venue.rounds;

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

  if (!statsOn) return { kind: 'back' };
  return {
    kind: 'ready',
    glide,
    props: {
      history,
      historyFailed: venue.failed,
      onRetry: venue.retry,
      now,
      course,
      courses,
      onCourse: onPick,
      centre,
      onBack,
      onOrder: order.open,
      orderBadge: couponWaits,
    },
  };
}
