import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNavBottom } from '@/components/nav/bottom-nav';
import { scoreGridMetrics, scoresLayout } from '@/components/scores/score-grid-layout';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { holeInOneLayout } from '@/screens/hole-in-one/hole-in-one-layout';
import type { MomentLayout } from '@/screens/hole-in-one/moment-plan';
import { useTheme } from '@/theme/theme-provider';

import { roundGeometry } from './round-layout';
import type { ScoresView } from './scores-view';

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
  const navBottom = useNavBottom(true);
  const navTop = height - navBottom - theme.round.navHeight;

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
    // Where the coupon drops: the Order tab's middle, or the ring's without Order.
    const side = (width - inset * 2 - theme.round.navCentreColumn) / 2;
    return {
      ballX: geometry.cx,
      ballY: geometry.spotY,
      radius: geometry.ballSize / 2,
      couponY: insets.top + holeInOneLayout.couponCentre,
      orderX: orderTab ? inset + side / 2 : width / 2,
      orderY: height - navBottom - theme.round.navHeight / 2,
    };
  }, [
    orderTab,
    geometry,
    height,
    navBottom,
    insets.top,
    theme.layout.screenInset,
    theme.round,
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
