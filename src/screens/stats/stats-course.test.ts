import { venues } from '@/venue/venues';

import { courseSegments, shownCourse } from './stats-course';

const { cync, par } = venues;

describe('the course Stats shows', () => {
  it('has no switch where the venue has one course', () => {
    expect(courseSegments(cync)).toEqual([]);
    expect(shownCourse(cync, null, null)).toBeUndefined();
  });

  it('lists the venue’s courses', () => {
    expect(courseSegments(par).map((c) => c.label)).toEqual(['Fern', 'Slate']);
  });

  it('follows the ground’s course, the first before any', () => {
    expect(shownCourse(par, null, null)).toBe('fern');
    expect(shownCourse(par, 'slate', null)).toBe('slate');
    expect(shownCourse(par, 'gone', null)).toBe('fern');
  });

  it('keeps a pick made here while the ground stays on the course it was made over', () => {
    const pick = { course: 'slate', over: 'fern' };
    expect(shownCourse(par, 'fern', pick)).toBe('slate');
    expect(shownCourse(par, null, pick)).toBe('slate');
    expect(shownCourse(par, 'slate', { course: 'fern', over: 'fern' })).toBe('slate');
    expect(shownCourse(par, 'fern', { course: 'gone', over: 'fern' })).toBe('fern');
  });
});
