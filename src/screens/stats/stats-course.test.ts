import { venues } from '@/venue/venues';

import { courseChoices, pickerPlace, shownCourse } from './stats-course';

const { cync, par } = venues;

describe('the course Stats shows', () => {
  it('has no switch where the venue has one course', () => {
    expect(courseChoices(cync)).toEqual([]);
    expect(shownCourse(cync, null, null)).toBeUndefined();
  });

  it('lists the venue’s courses with their holes and par', () => {
    expect(courseChoices(par).map((c) => [c.name, c.line])).toEqual([
      ['Fern', '18 holes · par 50'],
      ['Slate', '18 holes · par 56'],
    ]);
    expect(courseChoices(par)[1].said).toBe('Slate, 18 holes, par 56');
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

describe('where the course menu opens', () => {
  const room = {
    screen: 375,
    inset: 24,
    button: 44,
    headerBottom: 101,
    scrolled: 0,
    width: 232,
    gap: 8,
  };

  it('opens centred under the title, growing from its middle', () => {
    expect(pickerPlace('title', room)).toEqual({ top: 109, left: 71.5, originX: 116 });
  });

  it('opens at the screen edge under the left button, growing from the button', () => {
    expect(pickerPlace('button', room)).toEqual({ top: 109, left: 24, originX: 22 });
  });

  it('stays on a narrow screen and follows the header up as it scrolls away', () => {
    const narrow = pickerPlace('title', { ...room, screen: 260, scrolled: 40 });
    expect(narrow.left).toBe(24);
    expect(narrow.originX).toBe(106);
    expect(narrow.top).toBe(69);
  });
});
