import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { GlideProvider, useGlideScreen } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { BackToJoin } from '@/navigation/back-to-join';
import { roundStore, useRound } from '@/round/app-round';
import { PickCourseScreen } from '@/screens/pick-course/pick-course-screen';
import { useVenue } from '@/theme/theme-provider';
import { courseStore, useCourse } from '@/venue/app-course';
import type { CourseId } from '@/venue/types';

/** Pick your course (docs/screens/pick-course.md): PAR only, between Join and Pick your ball. */
export default function PickCourseRoute() {
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const round = useRound((s) => s.round);
  const courses = useVenue().courses;
  const startId = useCourse((s) => s.courseId);

  // The round is left only once this screen has gone, so it never shows empty on the way out.
  const leaving = useRef(false);
  const onBack = useCallback(
    () =>
      glide.go(-1, () => {
        leaving.current = true;
        router.dismissTo('/');
      }),
    [glide],
  );
  useEffect(
    () => () => {
      if (leaving.current) void roundStore.getState().leave();
    },
    [],
  );
  const onPlay = useCallback(
    (id: CourseId) =>
      glide.go(1, () => {
        courseStore.getState().pick(id);
        router.push('/pick-ball');
      }),
    [glide],
  );

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;
  if (!round || !courses?.length) return <LoadingView />;

  return (
    <GlideProvider value={glide}>
      <PickCourseScreen courses={courses} startId={startId} onBack={onBack} onPlay={onPlay} />
    </GlideProvider>
  );
}
