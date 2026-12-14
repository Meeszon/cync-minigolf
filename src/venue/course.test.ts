import {
  courseOf,
  groundCourse,
  hasCourses,
  holesOf,
  parOf,
  roundCourses,
  withCourse,
} from './course';
import { venues } from './venues';

const { par, cync } = venues;

describe('courses', () => {
  it('only PAR has a course picker', () => {
    expect(hasCourses(par)).toBe(true);
    expect(hasCourses(cync)).toBe(false);
    expect(hasCourses(venues.tapins)).toBe(false);
  });

  it('falls back to the first course while none, or an unknown one, is picked', () => {
    expect(courseOf(par, null)?.id).toBe('fern');
    expect(courseOf(par, 'gone')?.id).toBe('fern');
    expect(courseOf(par, 'slate')?.id).toBe('slate');
    expect(courseOf(cync, 'slate')).toBeNull();
  });

  it('PAR plays on Fern until a course is picked', () => {
    expect(withCourse(par, null)).toBe(par);
    expect(par.brand.gradients.ground.colors[0]).toBe('#1F8559');
  });

  it('takes on the picked course’s ground and colours, keeping the rest of the brand', () => {
    const slate = withCourse(par, 'slate');
    expect(slate.brand.gradients.ground.colors).toEqual(['#2A5A70', '#20475A', '#0E2433']);
    expect(slate.brand.colors.ink).toBe('#1E4558');
    expect(slate.brand.colors.buttonFill).toBe('rgba(120,190,230,0.14)');
    expect(slate.brand.ball).toBe(par.brand.ball);
    expect(slate.brand.type).toBe(par.brand.type);
    expect(slate.courses).toBe(par.courses);
    expect(withCourse(slate, 'fern').brand.colors).toBe(par.brand.colors);
  });

  it('leaves a venue without courses alone', () => {
    expect(withCourse(cync, 'slate')).toBe(cync);
  });

  it('gives each course its own ground and the facts the board shows', () => {
    const courses = par.courses ?? [];
    expect(courses.map((c) => [c.name, holesOf(c), parOf(c), c.skill])).toEqual([
      ['Fern', 18, 50, 2],
      ['Slate', 18, 56, 3],
    ]);
    const grounds = courses.map((c) => c.gradients.ground.colors.join());
    expect(new Set(grounds).size).toBe(courses.length);
  });

  it('gives a round the courses with their holes and pars, PAR only', () => {
    const [fern, slate] = roundCourses(par);
    expect(fern.id).toBe('fern');
    expect(slate.holes).toHaveLength(18);
    expect(slate.holes[0]).toEqual({ number: 1, par: 3 });
    expect(slate.holes.reduce((sum, h) => sum + h.par, 0)).toBe(56);
    expect(roundCourses(cync)).toEqual([]);
  });

  it('grounds the app on the round’s course while in one, else on the pick', () => {
    const [fern, slate] = roundCourses(par);
    const round = { joinCode: '1', course: slate, courses: [fern, slate], balls: [] };
    expect(groundCourse(round, 'fern')).toBe('slate');
    expect(groundCourse(null, 'fern')).toBe('fern');
    expect(groundCourse({ ...round, course: { holes: [] } }, 'fern')).toBe('fern');
  });
});
