import { useEffect, useRef } from 'react';

import type { CourseId, GameState, Round } from '@/domain';
import type { VenueCourse } from '@/venue/types';

import { ROUND_COPY } from './round-copy';

interface CourseFrame {
  course: CourseId | undefined;
  started: boolean;
}

/** "Playing Slate now" once a started round moves to another course; null otherwise. */
export function courseNote(
  before: CourseFrame,
  now: CourseFrame,
  courses: readonly VenueCourse[] | undefined,
): string | null {
  if (!before.started || now.course === undefined || now.course === before.course) return null;
  const name = courses?.find((c) => c.id === now.course)?.name;
  return name ? ROUND_COPY.playingCourse(name) : null;
}

export function useCourseNote(
  round: Round,
  game: GameState,
  courses: readonly VenueCourse[] | undefined,
  show: (note: string) => void,
) {
  const course = round.course.id;
  const started = game.status === 'playing';
  const last = useRef({ course, started });
  useEffect(() => {
    const now = { course, started };
    const note = courseNote(last.current, now, courses);
    last.current = now;
    if (note) show(note);
  }, [course, courses, show, started]);
}
