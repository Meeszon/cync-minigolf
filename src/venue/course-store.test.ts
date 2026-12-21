import { memoryStorage } from '@/round/storage';
import { settle } from '@/testing/settle';

import { COURSE_KEY, createCourseStore } from './course-store';

const saved = (courseId: string, roundId: string) =>
  memoryStorage({ [COURSE_KEY]: JSON.stringify({ courseId, roundId }) });

describe('the course store', () => {
  it('starts with no course and is ready once the saved pick is read', async () => {
    const store = createCourseStore(memoryStorage({ [COURSE_KEY]: 'slate' }));
    expect(store.getState()).toMatchObject({ courseId: null, ready: false });
    await settle();
    expect(store.getState()).toMatchObject({ courseId: null, ready: true });
  });

  it('brings back the pick of the round it was made in after a relaunch', async () => {
    const store = createCourseStore(saved('slate', 'round-1'));
    store.getState().enterRound('round-1');
    await settle();
    expect(store.getState().courseId).toBe('slate');
  });

  it('drops the pick when another round is entered, before or after the saved one is read', async () => {
    const early = createCourseStore(saved('slate', 'round-1'));
    early.getState().enterRound('round-2');
    await settle();
    expect(early.getState().courseId).toBeNull();

    const storage = saved('slate', 'round-1');
    const late = createCourseStore(storage);
    await settle();
    late.getState().enterRound('round-2');
    expect(late.getState().courseId).toBeNull();
    await settle();
    expect(JSON.parse(storage.data.get(COURSE_KEY)!)).toEqual({
      courseId: null,
      roundId: 'round-2',
    });
  });

  it('saves a pick with its round', async () => {
    const storage = memoryStorage();
    const store = createCourseStore(storage);
    await settle();
    store.getState().enterRound('round-1');
    store.getState().pick('fern');
    await settle();
    expect(JSON.parse(storage.data.get(COURSE_KEY)!)).toEqual({
      courseId: 'fern',
      roundId: 'round-1',
    });
  });
});
