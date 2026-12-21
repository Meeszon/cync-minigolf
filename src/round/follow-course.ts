import type { CourseStore } from '@/venue/course-store';

import type { RoundStore } from './round-store';

export function followCourse(rounds: RoundStore, courses: CourseStore) {
  courses.subscribe(({ courseId }) => rounds.getState().setPickedCourse(courseId));
  rounds.subscribe(({ round, pickedCourse }, was) => {
    if (!round) return;
    if (round.id !== courses.getState().roundId) {
      courses.getState().enterRound(round.id);
      return;
    }
    const teed = round.course.id;
    const moved =
      was.round?.id === round.id &&
      was.pickedCourse === pickedCourse &&
      was.round.course.id !== teed;
    if (moved && teed && teed !== pickedCourse) courses.getState().pick(teed);
  });
}
