import type { Round, RoundEvent } from '@/domain';
import { settle } from '@/testing/settle';
import { createCourseStore } from '@/venue/course-store';

import { followCourse } from './follow-course';
import type { RoundListener, RoundService } from './round-service';
import { createRoundStore } from './round-store';
import { memoryStorage } from './storage';

const holes = [{ number: 1, par: 2 }];
const fern = { id: 'fern', holes };
const slate = { id: 'slate', holes };
const parRound = (id: string, joinCode: string): Round => ({
  id,
  joinCode,
  venue: 'par',
  dayPass: false,
  course: fern,
  courses: [fern, slate],
  balls: [{ id: 'red', colorName: 'Red' }],
});
const rounds = [parRound('round-1', '1111'), parRound('round-2', '2222')];

function setup() {
  const listeners = new Set<RoundListener>();
  const service: RoundService = {
    join: async (code) => {
      const round = rounds.find((r) => r.joinCode === code)!;
      return {
        ok: true,
        claimedBall: null,
        session: {
          round,
          subscribe: (listener) => {
            listeners.add(listener);
            return () => listeners.delete(listener);
          },
          claimBall: async () => ({ ok: true }),
          releaseBall: async () => ({ ok: true }),
          nameBall: async () => ({ ok: true }),
          fixScore: async () => ({ ok: true }),
          scoreField: async () => null,
          nextRound: async () => ({ ok: false, reason: 'invalid' }),
          close: () => listeners.clear(),
        },
      };
    },
    redeemCoupon: async () => ({ ok: true }),
  };
  const roundStore = createRoundStore({
    service,
    storage: memoryStorage(),
    rules: { strokeCap: 9 },
  });
  const courseStore = createCourseStore(memoryStorage());
  followCourse(roundStore, courseStore);
  const push = (...events: RoundEvent[]) => listeners.forEach((l) => l.onEvents(events));
  const course = () => roundStore.getState().round?.course.id;
  return { roundStore, courseStore, push, course };
}

describe('the course follows the round', () => {
  it('keeps a pick and a tee within the round, and starts the next round on the default course', async () => {
    const { roundStore, courseStore, push, course } = setup();
    await settle();
    await roundStore.getState().join('1111');
    courseStore.getState().pick('slate');
    expect(course()).toBe('slate');

    push({ seq: 1, type: 'ballAtTee', hole: 1, ball: 'red', course: 'fern' });
    expect(courseStore.getState().courseId).toBe('fern');
    push({ seq: 2, type: 'ballAtTee', hole: 1, ball: 'red', course: 'slate' });
    expect(courseStore.getState().courseId).toBe('slate');

    await roundStore.getState().join('2222');
    expect(course()).toBe('fern');
    expect(courseStore.getState().courseId).toBeNull();
  });
});
