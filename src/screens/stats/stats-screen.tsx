import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { EdgeFade } from '@/components/edge-fade';
import { GlideView } from '@/components/motion';
import { BottomNav, useBottomNavSpace, type NavCentre } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import type { Segment } from '@/components/segmented-tabs';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import type { CourseId } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { StatsBody } from './stats-body';
import { StatsHeader } from './stats-header';
import { statsLayout } from './stats-layout';
import type { StatsHistory } from './stats-view';

export interface StatsScreenProps {
  /** Null while the venue's history loads: the ground, header and nav show alone. */
  history: StatsHistory | null;
  now: number;
  /** The course shown, where the venue has several. */
  course?: CourseId;
  /** The switch's courses; none where the venue has one. */
  courses?: readonly Segment<CourseId>[];
  onCourse?: (course: CourseId) => void;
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
  course,
  courses = [],
  onCourse,
  centre,
  onBack,
  onOrder,
  orderBadge,
}: StatsScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const help = useHelpSheet();
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));
  const { nav } = statsLayout;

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
              paddingTop:
                headerBottom +
                (courses.length > 1 ? statsLayout.courses.above : statsLayout.belowHeader),
              paddingHorizontal: theme.layout.screenInset,
              paddingBottom: navSpace + nav.listEnd,
            }}
          >
            {history && (
              <StatsBody
                history={history}
                now={now}
                course={course}
                courses={courses}
                onCourse={onCourse}
                width={width - 2 * theme.layout.screenInset}
              />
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
      <HelpSheet copy={copy.help.stats} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
});
