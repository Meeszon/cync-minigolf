// A venue with several courses (PAR): the course is the one the balls are on, never locked.

import type { Course, CourseId, Round, RoundEvent } from './types';

const known = (round: Round, id: CourseId | undefined): Course | undefined =>
  id === undefined ? undefined : round.courses?.find((c) => c.id === id);

/** The round on `id`, the phone's pick, until a ball lands on a tee; an unknown id changes nothing. */
export function startingOn(round: Round, id: CourseId | null | undefined): Round {
  const course = known(round, id ?? undefined);
  return course && course !== round.course ? { ...round, course } : round;
}

/** The course of the last tee that named one of the round's courses; the round's own till then. */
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

/**
 * The events on the card of `course`, from events sorted by `seq`. A sensor event goes by its own
 * course; one without (a fix) by the course in play when it came. The rest belong to every card.
 */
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
