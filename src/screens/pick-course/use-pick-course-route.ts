import { router } from 'expo-router';
import { useCallback } from 'react';

import { useGlideScreen } from '@/components/motion';
import { afterCourseRoute, inNextRoundSetup, seatedIn } from '@/navigation/course-flow';
import { outOfRound, type RouteState } from '@/navigation/route-state';
import { useLeaveOnExit } from '@/navigation/use-leave-on-exit';
import { roundStore, useRound } from '@/round/app-round';
import { useVenue } from '@/theme/theme-provider';
import { courseStore, useCourse } from '@/venue/app-course';
import type { CourseId } from '@/venue/types';

import type { PickCourseScreenProps } from './pick-course-screen';

export function usePickCourseRoute(): RouteState<PickCourseScreenProps> {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const courses = useVenue().courses;
  const startId = useCourse((s) => s.courseId);

  const seated = useRound((s) => seatedIn(s.game?.players, s.claimedBall));
  const entered = useRound((s) => s.enteredRound);
  const backToReturnBalls = inNextRoundSetup(seated, entered);
  const leaveOnExit = useLeaveOnExit();
  const onClose = useCallback(
    () =>
      glide.go(-1, () => {
        if (backToReturnBalls) {
          router.dismissTo('/');
          router.push('/return-balls');
          return;
        }
        leaveOnExit();
        router.dismissTo('/');
      }),
    [backToReturnBalls, glide, leaveOnExit],
  );
  const next = afterCourseRoute(seated);
  const onPlay = useCallback(
    (id: CourseId) =>
      glide.go(1, () => {
        courseStore.getState().pick(id);
        if (next === '/round') void roundStore.getState().setEnteredRound(true);
        router.push(next);
      }),
    [glide, next],
  );

  if (outOfRound(status)) return { kind: 'back' };
  if (!round || !courses?.length) return { kind: 'loading' };
  return { kind: 'ready', glide, props: { courses, startId, onClose, onPlay } };
}
