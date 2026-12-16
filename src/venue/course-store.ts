import { createStore, type StoreApi } from 'zustand/vanilla';

import type { KeyValueStorage } from '@/round/storage';

import type { CourseId } from './types';

export const COURSE_KEY = 'venue.course';

export interface CourseState {
  courseId: CourseId | null;
  ready: boolean;
  pick: (id: CourseId) => void;
}

export type CourseStore = StoreApi<CourseState>;

export function createCourseStore(storage: KeyValueStorage): CourseStore {
  const store = createStore<CourseState>()((set) => ({
    courseId: null,
    ready: false,
    pick: (courseId) => {
      set({ courseId });
      void storage.setItem(COURSE_KEY, courseId).catch(() => undefined);
    },
  }));
  void storage
    .getItem(COURSE_KEY)
    .then((saved) => {
      if (saved && store.getState().courseId === null) store.setState({ courseId: saved });
    })
    .catch(() => undefined)
    .finally(() => store.setState({ ready: true }));
  return store;
}
