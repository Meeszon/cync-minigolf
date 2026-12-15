import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { haptics, useTimeline } from '@/components/motion';
import { SEGMENTS, SegmentedTabs } from '@/components/segmented-tabs';
import { useCopy } from '@/copy';
import type { CourseId } from '@/domain';
import type { Period } from '@/stats/types';

import { RankRail } from './rank-rail';
import { StatNumbers } from './stat-numbers';
import { statsLayout } from './stats-layout';
import { openingPeriod, periodSegments, statsView, type StatsHistory } from './stats-view';

interface StatsBodyProps {
  history: StatsHistory;
  now: number;
  course?: CourseId;
  /** The content's width. */
  width: number;
}

const NONE_OPENED: readonly number[] = [];

/** The numbers, the period switch and the rail; mounts once the history is in. */
export function StatsBody({ history, now, course, width }: StatsBodyProps) {
  const copy = useCopy();
  const segments = useMemo(() => periodSegments(copy), [copy]);
  const reduceMotion = useReducedMotion();
  const { later, clear } = useTimeline(reduceMotion);
  const [period, setPeriod] = useState<Period>(() => openingPeriod(history, now, course));
  const shows = `${course ?? ''}/${period}`;
  // Stretches opened on the rail; another course or period starts closed.
  const [opening, setOpening] = useState({ shows, opened: NONE_OPENED });
  const opened = opening.shows === shows ? opening.opened : NONE_OPENED;
  const view = useMemo(
    () => statsView(history, period, now, course, opened),
    [course, history, now, opened, period],
  );

  const pickPeriod = (next: Period) => {
    if (next === period) return;
    setPeriod(next);
    clear();
    later(reduceMotion ? 0 : SEGMENTS.thumbMs, haptics.tick);
  };
  const open = (from: number) => setOpening({ shows, opened: [...opened, from] });

  return (
    <>
      <StatNumbers cells={view.cells} width={width} />
      <View style={{ marginTop: statsLayout.periodAbove }}>
        <SegmentedTabs
          segments={segments}
          active={period}
          onPick={pickPeriod}
          width={width}
          accessibilityLabel={copy.stats.periodSwitch}
          testID="period"
        />
      </View>
      <View style={{ marginTop: statsLayout.railAbove }}>
        <RankRail rows={view.rail} empty={view.empty} shows={shows} onOpen={open} />
      </View>
    </>
  );
}
