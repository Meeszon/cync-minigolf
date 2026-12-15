import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNavBottom } from '@/components/nav/bottom-nav';
import { scoreGridMetrics, scoresLayout } from '@/components/scores/score-grid-layout';
import type { ScoresView } from '@/components/scores/scores-view';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { holeInOneLayout } from './hole-in-one/hole-in-one-layout';
import type { MomentLayout } from './hole-in-one/moment-plan';
import { useTheme } from '@/theme/theme-provider';

import { roundGeometry } from './round-layout';

/** Where everything on the round screen sits, for this window. */
export function useRoundGeometry({
  players,
  scores,
  orderTab,
}: {
  players: number;
  scores: ScoresView;
  orderTab: boolean;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const navBottom = useNavBottom();
  const navTop = height - navBottom - theme.layout.nav.height;

  const geometry = useMemo(
    () =>
      roundGeometry({
        width,
        height,
        headerBottom,
        navTop,
        players,
        layout: theme.round,
        fix: theme.fix,
      }),
    [headerBottom, height, navTop, players, theme.fix, theme.round, width],
  );

  const momentLayout = useMemo<MomentLayout>(() => {
    const inset = theme.layout.screenInset;
    // Where the coupon drops: the Order tab's middle (the row's first third), or the ring's.
    const third = (width - inset * 2) / 3;
    return {
      ballX: geometry.cx,
      ballY: geometry.spotY,
      radius: geometry.ballSize / 2,
      couponY: insets.top + holeInOneLayout.couponCentre,
      orderX: orderTab ? inset + third / 2 : width / 2,
      orderY: height - navBottom - theme.layout.nav.height / 2,
    };
  }, [
    orderTab,
    geometry,
    height,
    navBottom,
    insets.top,
    theme.layout.screenInset,
    theme.layout.nav.height,
    width,
  ]);

  const scoresTop = headerBottom + scoresLayout.top;
  const gridMetrics = useMemo(
    () =>
      scoreGridMetrics({
        width: width - scoresLayout.inset * 2,
        height: Math.min(height, navTop) - scoresLayout.bottom - scoresTop,
        holes: scores.holes,
        players: scores.columns.length,
        layout: scoresLayout,
      }),
    [height, navTop, scores.columns.length, scores.holes, scoresTop, width],
  );

  return {
    geometry,
    momentLayout,
    scoresTop,
    gridMetrics,
    canvasBottom: height - geometry.blockBottom,
    listBottom: height - geometry.listBottom,
    toastBottom: height - navTop + theme.spacing.md,
  };
}
