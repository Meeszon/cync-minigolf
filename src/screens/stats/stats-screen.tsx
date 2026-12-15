import { useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { EdgeFade } from '@/components/edge-fade';
import { GlideView, haptics, useTimeline } from '@/components/motion';
import { BottomNav, useBottomNavSpace, type NavCentre } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { SEGMENTS, SegmentedTabs } from '@/components/segmented-tabs';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import type { Period } from '@/stats/types';
import { useTheme } from '@/theme/theme-provider';

import { HELP_COPY } from '../help-copy';
import { RankRail } from './rank-rail';
import { StatNumbers } from './stat-numbers';
import { StatsHeader } from './stats-header';
import { statsLayout } from './stats-layout';
import { PERIODS, statsView, type StatsHistory } from './stats-view';

export interface StatsScreenProps {
  /** Null while the venue's history loads: the ground, header and nav show alone. */
  history: StatsHistory | null;
  now: number;
  /** The screen it came from. */
  centre: NavCentre;
  onBack: () => void;
  onOrder?: () => void;
  orderBadge?: boolean;
}

/** Course stats: the venue's finished rounds of today, the week or the month. */
export function StatsScreen({
  history,
  now,
  centre,
  onBack,
  onOrder,
  orderBadge,
}: StatsScreenProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const help = useHelpSheet();
  const { later, clear } = useTimeline(reduceMotion);
  const [period, setPeriod] = useState<Period>('today');
  const view = useMemo(() => history && statsView(history, period, now), [history, now, period]);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));
  const { nav } = statsLayout;

  const pick = (next: Period) => {
    if (next === period) return;
    setPeriod(next);
    clear();
    later(reduceMotion ? 0 : SEGMENTS.thumbMs, haptics.tick);
  };

  return (
    <Screen testID="stats-screen">
      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <EdgeFade
          top={headerBottom - theme.layout.iconButtonSize}
          bottomGone={navSpace + nav.fadeGone}
          bottomFull={navSpace + nav.fadeFull}
        >
          <Animated.ScrollView
            testID="stats-scroll"
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={{
              paddingTop: headerBottom + statsLayout.belowHeader,
              paddingHorizontal: theme.layout.screenInset,
              paddingBottom: navSpace + nav.listEnd,
            }}
          >
            {view && (
              <>
                <StatNumbers cells={view.cells} />
                <View style={{ marginTop: statsLayout.periodAbove }}>
                  <SegmentedTabs
                    segments={PERIODS}
                    active={period}
                    onPick={pick}
                    width={width - 2 * theme.layout.screenInset}
                    accessibilityLabel="Period"
                    testID="period"
                  />
                </View>
                <View style={{ marginTop: statsLayout.railAbove }}>
                  <RankRail rows={view.rail} empty={view.empty} period={period} />
                </View>
              </>
            )}
          </Animated.ScrollView>
        </EdgeFade>
      </GlideView>
      <StatsHeader scrollY={scrollY} onHelp={help.show} />
      <BottomNav
        centre={centre}
        active="stats"
        onCentre={onBack}
        onOrder={onOrder}
        orderBadge={orderBadge}
      />
      <HelpSheet copy={HELP_COPY.stats} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
});
