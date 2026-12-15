import { memoryStorage } from '@/round/storage';
import { settle } from '@/testing/settle';

import { COURSE_KEY, createCourseStore } from './course-store';

describe('the course store', () => {
  it('starts with no course and is ready once the saved pick is read', async () => {
    const store = createCourseStore(memoryStorage());
    expect(store.getState()).toMatchObject({ courseId: null, ready: false });
    await settle();
    expect(store.getState()).toMatchObject({ courseId: null, ready: true });
  });

  it('brings back the course picked before a relaunch', async () => {
    const store = createCourseStore(memoryStorage({ [COURSE_KEY]: 'slate' }));
    await settle();
    expect(store.getState()).toMatchObject({ courseId: 'slate', ready: true });
  });

  it('saves a pick, and a pick made while loading wins over the saved one', async () => {
    const storage = memoryStorage({ [COURSE_KEY]: 'slate' });
    const store = createCourseStore(storage);
    store.getState().pick('fern');
    await settle();
    expect(store.getState().courseId).toBe('fern');
    expect(storage.data.get(COURSE_KEY)).toBe('fern');
  });
});
