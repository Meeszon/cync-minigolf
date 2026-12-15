import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { EdgeFade } from '@/components/edge-fade';
import { haptics, useTimeline } from '@/components/motion';
import { BottomNav, useBottomNavSpace } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { SEGMENTS, SegmentedTabs } from '@/components/segmented-tabs';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { RankRail } from '@/screens/stats/rank-rail';
import { StatNumbers } from '@/screens/stats/stat-numbers';
import { statsLayout } from '@/screens/stats/stats-layout';
import { openingPeriod, PERIODS, statsHistory, statsView } from '@/screens/stats/stats-view';
import { useVenueHistory } from '@/stats/app-stats';
import type { Period } from '@/stats/types';
import { useTheme } from '@/theme/theme-provider';
import type { CourseId } from '@/venue/types';

interface StatsStandInProps {
  course: CourseId;
  /** The header, drawn over the content. */
  header: (help: () => void) => ReactNode;
  /** The picker's layer, over everything but the picker chrome. */
  children?: ReactNode;
}

/** Course stats as the screen draws it, from the venue's fake history, for the picker to open over. */
export function StatsStandIn({ course, header, children }: StatsStandInProps) {
  const copy = useCopy();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const help = useHelpSheet();
  const [now] = useState(Date.now);
  const venueId = theme.venue.id;
  const rounds = useVenueHistory(venueId, now);
  const history = useMemo(
    () => rounds && statsHistory(rounds, venueId, now, []),
    [now, rounds, venueId],
  );
  const { nav } = statsLayout;

  return (
    <Screen>
      <EdgeFade
        top={headerBottom - theme.layout.iconButtonSize}
        bottomGone={navSpace + nav.fadeGone}
        bottomFull={navSpace + nav.fadeFull}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={{
            paddingTop: headerBottom + statsLayout.belowHeader,
            paddingHorizontal: theme.layout.screenInset,
            paddingBottom: navSpace + nav.listEnd,
          }}
        >
          {history ? (
            <Body
              history={history}
              now={now}
              course={course}
              width={width - 2 * theme.layout.screenInset}
            />
          ) : null}
        </ScrollView>
      </EdgeFade>
      {header(help.show)}
      <BottomNav centre={{ kind: 'join' }} active="stats" onCentre={() => router.back()} />
      {children}
      <HelpSheet copy={copy.help.stats} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

function Body({
  history,
  now,
  course,
  width,
}: {
  history: NonNullable<ReturnType<typeof statsHistory>>;
  now: number;
  course: CourseId;
  width: number;
}) {
  const reduceMotion = useReducedMotion();
  const { later, clear } = useTimeline(reduceMotion);
  const [period, setPeriod] = useState<Period>(() => openingPeriod(history, now, course));
  const view = useMemo(
    () => statsView(history, period, now, course),
    [course, history, now, period],
  );
  const pickPeriod = (next: Period) => {
    if (next === period) return;
    setPeriod(next);
    clear();
    later(reduceMotion ? 0 : SEGMENTS.thumbMs, haptics.tick);
  };
  return (
    <>
      <StatNumbers cells={view.cells} width={width} />
      <View style={{ marginTop: statsLayout.periodAbove }}>
        <SegmentedTabs
          segments={PERIODS}
          active={period}
          onPick={pickPeriod}
          width={width}
          accessibilityLabel="Period"
        />
      </View>
      <View style={{ marginTop: statsLayout.railAbove }}>
        <RankRail rows={view.rail} empty={view.empty} shows={`${course}/${period}`} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
});
