import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { haptics, useTimeline } from '@/components/motion';
import { SEGMENTS, SegmentedTabs, type Segment } from '@/components/segmented-tabs';
import type { CourseId } from '@/domain';
import type { Period } from '@/stats/types';

import { CourseSwitch } from './course-switch';
import { RankRail } from './rank-rail';
import { StatNumbers } from './stat-numbers';
import { statsCopy } from './stats-copy';
import { statsLayout } from './stats-layout';
import { openingPeriod, PERIODS, statsView, type StatsHistory } from './stats-view';

interface StatsBodyProps {
  history: StatsHistory;
  now: number;
  course?: CourseId;
  courses: readonly Segment<CourseId>[];
  onCourse?: (course: CourseId) => void;
  /** The content's width. */
  width: number;
}

/** The numbers, the switches and the rail; mounts once the history is in. */
export function StatsBody({ history, now, course, courses, onCourse, width }: StatsBodyProps) {
  const reduceMotion = useReducedMotion();
  const { later, clear } = useTimeline(reduceMotion);
  const [period, setPeriod] = useState<Period>(() => openingPeriod(history, now, course));
  const view = useMemo(
    () => statsView(history, period, now, course),
    [course, history, now, period],
  );

  const tickOnLanding = () => {
    clear();
    later(reduceMotion ? 0 : SEGMENTS.thumbMs, haptics.tick);
  };
  const pickPeriod = (next: Period) => {
    if (next === period) return;
    setPeriod(next);
    tickOnLanding();
  };
  const pickCourse = (next: CourseId) => {
    if (next === course) return;
    onCourse?.(next);
    tickOnLanding();
  };

  return (
    <>
      {course !== undefined && courses.length > 1 ? (
        <View style={{ marginBottom: statsLayout.courses.below }}>
          <CourseSwitch courses={courses} active={course} onPick={pickCourse} />
        </View>
      ) : null}
      <StatNumbers cells={view.cells} width={width} />
      <View style={{ marginTop: statsLayout.periodAbove }}>
        <SegmentedTabs
          segments={PERIODS}
          active={period}
          onPick={pickPeriod}
          width={width}
          accessibilityLabel={statsCopy.periodSwitch}
          testID="period"
        />
      </View>
      <View style={{ marginTop: statsLayout.railAbove }}>
        <RankRail rows={view.rail} empty={view.empty} shows={`${course ?? ''}/${period}`} />
      </View>
    </>
  );
}
