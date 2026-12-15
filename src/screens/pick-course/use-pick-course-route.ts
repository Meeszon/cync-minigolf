import { router } from 'expo-router';
import { useCallback } from 'react';

import { useGlideScreen } from '@/components/motion';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveOnExit } from '@/navigation/use-leave-on-exit';
import { useRound } from '@/round/app-round';
import { useVenue } from '@/theme/theme-provider';
import { courseStore, useCourse } from '@/venue/app-course';
import type { CourseId } from '@/venue/types';

import type { PickCourseScreenProps } from './pick-course-screen';

/** Pick your course (docs/screens/pick-course.md): PAR only, between Join and Pick your ball. */
export function usePickCourseRoute(): RouteState<PickCourseScreenProps> {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const courses = useVenue().courses;
  const startId = useCourse((s) => s.courseId);

  const leaveOnExit = useLeaveOnExit();
  const onBack = useCallback(
    () =>
      glide.go(-1, () => {
        leaveOnExit();
        router.dismissTo('/');
      }),
    [glide, leaveOnExit],
  );
  const onPlay = useCallback(
    (id: CourseId) =>
      glide.go(1, () => {
        courseStore.getState().pick(id);
        router.push('/pick-ball');
      }),
    [glide],
  );

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !courses?.length) return { kind: 'loading' };
  return { kind: 'ready', glide, props: { courses, startId, onBack, onPlay } };
}
