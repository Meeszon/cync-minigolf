import { useCallback, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, type HostInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { EdgeFade } from '@/components/edge-fade';
import { LoadFailed } from '@/components/load-failed';
import { GlideView, haptics, type GlideDirection } from '@/components/motion';
import { BottomNav, useBottomNavSpace, type NavCentre } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import type { CourseId } from '@/domain';
import { useTheme } from '@/theme/theme-provider';

import { CoursePicker } from './course-picker';
import { StatsBody } from './stats-body';
import type { CourseChoice, PickerFrom } from './stats-course';
import { StatsHeader, type HeaderCourse } from './stats-header';
import { statsLayout } from './stats-layout';
import type { StatsHistory } from './stats-view';

export interface StatsScreenProps {
  /** Null while the venue's history loads: the ground, header and nav show alone. */
  history: StatsHistory | null;
  /** The history got no answer: a quiet line and Try again in its place. */
  historyFailed?: boolean;
  onRetry?: () => void;
  now: number;
  /** The course shown, where the venue has several. */
  course?: CourseId;
  /** The courses to pick from; none where the venue has one. */
  courses?: readonly CourseChoice[];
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
  historyFailed = false,
  onRetry,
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
  const [picker, setPicker] = useState<{ open: boolean; from: PickerFrom; scrolled: number }>({
    open: false,
    from: 'title',
    scrolled: 0,
  });
  const titleRef = useRef<HostInstance>(null);
  const buttonRef = useRef<HostInstance>(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => scrollY.set(event.contentOffset.y));
  const { nav } = statsLayout;

  const shown = courses.findIndex((c) => c.id === course);
  const [dir, setDir] = useState<GlideDirection>(1);
  const openPicker = (from: PickerFrom) =>
    setPicker({ open: true, from, scrolled: Math.min(statsLayout.headerGone, scrollY.get()) });
  const closePicker = useCallback(() => setPicker((s) => ({ ...s, open: false })), []);
  const pickCourse = (next: CourseId) => {
    closePicker();
    if (next === course) return;
    setDir(courses.findIndex((c) => c.id === next) > shown ? 1 : -1);
    onCourse?.(next);
    haptics.tick();
  };
  const header: HeaderCourse | undefined =
    shown >= 0
      ? {
          name: courses[shown].name,
          dir,
          open: picker.open,
          onTitle: () => openPicker('title'),
          onButton: () => openPicker('button'),
        }
      : undefined;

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
            {history && (
              <StatsBody
                history={history}
                now={now}
                course={course}
                width={width - 2 * theme.layout.screenInset}
              />
            )}
          </Animated.ScrollView>
        </EdgeFade>
        {historyFailed && onRetry ? (
          <LoadFailed
            message={copy.connection.statsFailed}
            retryLabel={copy.error.retry}
            onRetry={onRetry}
            style={[styles.failed, { top: headerBottom, bottom: navSpace }]}
          />
        ) : null}
      </GlideView>
      <StatsHeader
        scrollY={scrollY}
        course={header}
        titleRef={titleRef}
        buttonRef={buttonRef}
        onHelp={help.show}
      />
      <BottomNav
        centre={centre}
        active="stats"
        onCentre={onBack}
        onOrder={onOrder}
        orderBadge={orderBadge}
      />
      <HelpSheet copy={copy.help.stats} open={help.open} onClose={help.hide} />
      {header ? (
        <CoursePicker
          open={picker.open}
          from={picker.from}
          scrolled={picker.scrolled}
          trigger={picker.from === 'title' ? titleRef : buttonRef}
          courses={courses}
          current={course}
          onPick={pickCourse}
          onClose={closePicker}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  failed: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
