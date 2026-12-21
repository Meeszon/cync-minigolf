import { courseOf, groundCourse, holesOf, roundCourses, withCourse } from './course';
import { venues } from './venues';

const { par, cync } = venues;

describe('courses', () => {
  it('falls back to the first course while none, or an unknown one, is picked', () => {
    expect(courseOf(par, null)?.id).toBe('fern');
    expect(courseOf(par, 'gone')?.id).toBe('fern');
    expect(courseOf(par, 'slate')?.id).toBe('slate');
    expect(courseOf(cync, 'slate')).toBeNull();
  });

  it('takes on the picked course’s ground and colours, keeping the rest of the brand', () => {
    const course = courseOf(par, 'slate')!;
    const slate = withCourse(par, 'slate');
    expect(slate.brand.gradients).toBe(course.gradients);
    expect(slate.brand.colors).toBe(course.colors);
    expect(slate.brand.ball).toBe(par.brand.ball);
    expect(slate.brand.type).toBe(par.brand.type);
    expect(slate.courses).toBe(par.courses);
    expect(withCourse(slate, 'fern').brand.colors).toBe(par.brand.colors);
  });

  it('leaves the brand alone without a pick or without courses', () => {
    expect(withCourse(par, null)).toBe(par);
    expect(withCourse(cync, 'slate')).toBe(cync);
  });

  it('gives a round the courses with their holes, PAR only', () => {
    const rounds = roundCourses(par);
    expect(rounds.map((c) => c.id)).toEqual(par.courses?.map((c) => c.id));
    expect(rounds[1].holes).toHaveLength(holesOf(par.courses![1]));
    expect(roundCourses(cync)).toEqual([]);
  });

  it('grounds the app on the round’s course while in one, else on the pick', () => {
    const [fern, slate] = roundCourses(par);
    const round = {
      id: 'round-1',
      joinCode: '1',
      venue: 'par' as const,
      dayPass: true,
      course: slate,
      courses: [fern, slate],
      balls: [],
    };
    expect(groundCourse(round, 'fern')).toBe('slate');
    expect(groundCourse(null, 'fern')).toBe('fern');
    expect(groundCourse({ ...round, course: { holes: [] } }, 'fern')).toBe('fern');
  });
});
