import { venues } from '@/venue/venues';

import { courseNote } from './use-course-note';

const courses = venues.par.courses;

describe('courseNote', () => {
  it('says the new course once a started round moves to it', () => {
    const note = courseNote(
      { course: 'fern', started: true },
      { course: 'slate', started: true },
      courses,
    );
    expect(note).toBe('Playing Slate now');
  });

  it('stays quiet before the round starts, on the same course, or with no courses', () => {
    const fern = { course: 'fern', started: true };
    expect(
      courseNote({ ...fern, started: false }, { course: 'slate', started: true }, courses),
    ).toBeNull();
    expect(courseNote(fern, fern, courses)).toBeNull();
    expect(courseNote(fern, { course: 'slate', started: true }, undefined)).toBeNull();
  });
});
