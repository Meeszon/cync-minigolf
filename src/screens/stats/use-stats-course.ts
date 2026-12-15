import { useCallback, useMemo } from 'react';
import { create } from 'zustand';

import { useRound } from '@/round/app-round';
import { useTheme } from '@/theme/theme-provider';
import { useCourse } from '@/venue/app-course';
import { groundCourse } from '@/venue/course';
import type { CourseId } from '@/venue/types';

import { courseChoices, shownCourse, type CoursePick } from './stats-course';

/** Kept for the visit: gone when the app closes. */
const usePick = create<{ pick: CoursePick | null }>()(() => ({ pick: null }));

/** The course Stats shows and the courses to pick from; empty where the venue has one course. */
export function useStatsCourse() {
  const { venue } = useTheme();
  const round = useRound((s) => s.round);
  const picked = useCourse((s) => s.courseId);
  const pick = usePick((s) => s.pick);
  const ground = groundCourse(round, picked);
  const course = shownCourse(venue, ground, pick);
  const fallback = shownCourse(venue, ground, null);
  const onPick = useCallback(
    (next: CourseId) => {
      if (fallback !== undefined) usePick.setState({ pick: { course: next, over: fallback } });
    },
    [fallback],
  );
  const courses = useMemo(() => courseChoices(venue), [venue]);
  return { course, courses, onPick };
}
