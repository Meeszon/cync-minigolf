import type { Course, CourseId, Round, RoundEvent } from './types';

const known = (round: Round, id: CourseId | undefined): Course | undefined =>
  id === undefined ? undefined : round.courses?.find((c) => c.id === id);

export function startingOn(round: Round, id: CourseId | null | undefined): Round {
  const course = known(round, id ?? undefined);
  return course && course !== round.course ? { ...round, course } : round;
}

export function courseInPlay(round: Round, events: readonly RoundEvent[]): Course {
  let course = round.course;
  let at = -Infinity;
  let ended = Infinity;
  for (const e of events) if (e.type === 'roundEnded') ended = Math.min(ended, e.seq);
  for (const e of events) {
    if (e.type !== 'ballAtTee' || e.seq <= at || e.seq > ended) continue;
    const named = known(round, e.course);
    if (!named) continue;
    course = named;
    at = e.seq;
  }
  return course;
}

export function cardEvents(round: Round, sorted: readonly RoundEvent[], course: CourseId) {
  let current = round.course.id;
  let ended = false;
  return sorted.filter((e) => {
    if (e.type === 'roundEnded') ended = true;
    if (e.type === 'ballAtTee' && !ended) current = known(round, e.course)?.id ?? current;
    if (e.type !== 'ballAtTee' && e.type !== 'stroke' && e.type !== 'ballHoled') {
      return e.type !== 'scoreFixed' || current === course;
    }
    return (known(round, e.course)?.id ?? current) === course;
  });
}
