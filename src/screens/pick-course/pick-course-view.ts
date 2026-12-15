import { holesOf, parOf } from '@/venue/course';
import { SKILL_LEVELS, type VenueCourse } from '@/venue/types';

import { PICK_COURSE } from './pick-course-layout';

const M = PICK_COURSE.motion;

/** How far course `i` is from the centre, in slots, at scroll position `pos` (slots). */
function apart(i: number, pos: number) {
  'worklet';
  return i - pos;
}

/** `still`: Reduce Motion, fades only. `drift`: from `islandGeometry`. */
export function islandLook(i: number, pos: number, still: boolean, drift: number) {
  'worklet';
  const d = apart(i, pos);
  const a = Math.min(1, Math.abs(d));
  return {
    opacity: 1 - M.islandFade * a,
    translateX: still ? 0 : -Math.sign(d) * a * drift,
    scale: still ? 1 : 1 - M.islandShrink * a,
  };
}

/** The name, line, facts and button label: gone half way to the next course. */
export function textLook(i: number, pos: number, still: boolean) {
  'worklet';
  const d = apart(i, pos);
  return {
    opacity: Math.max(0, 1 - 2 * Math.abs(d)),
    translateX: still ? 0 : -M.textDrift * d,
  };
}

export function dotLook(i: number, pos: number) {
  'worklet';
  const near = Math.max(0, 1 - Math.abs(apart(i, pos)));
  const { width, wide, off } = PICK_COURSE.dot;
  return { width: width + (wide - width) * near, opacity: off + (1 - off) * near };
}

/** Each later course's ground lies over the first's. */
export function groundOpacity(i: number, pos: number) {
  'worklet';
  return i === 0 ? 1 : Math.max(0, 1 - Math.abs(apart(i, pos)));
}

export function courseAt(pos: number, count: number) {
  'worklet';
  return Math.max(0, Math.min(count - 1, Math.round(pos)));
}

export function courseSaid(course: VenueCourse): string {
  return `${course.name}, skill ${course.skill} of ${SKILL_LEVELS}, ${holesOf(course)} holes · Par ${parOf(course)}`;
}

export function playLabel(course: VenueCourse): string {
  return `Play ${course.name}`;
}
