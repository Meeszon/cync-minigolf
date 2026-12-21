import { createStore, type StoreApi } from 'zustand/vanilla';

import type { KeyValueStorage } from '@/round/storage';

import type { CourseId } from './types';

export const COURSE_KEY = 'venue.course';

interface SavedPick {
  courseId: CourseId | null;
  roundId: string | null;
}

export interface CourseState extends SavedPick {
  ready: boolean;
  pick: (id: CourseId) => void;
  enterRound: (roundId: string) => void;
  forget: () => void;
}

export type CourseStore = StoreApi<CourseState>;

function readPick(saved: string | null): SavedPick | null {
  try {
    const { courseId, roundId } = JSON.parse(saved ?? 'null') ?? {};
    return typeof roundId === 'string'
      ? { courseId: typeof courseId === 'string' ? courseId : null, roundId }
      : null;
  } catch {
    return null;
  }
}

export function createCourseStore(storage: KeyValueStorage): CourseStore {
  const save = ({ courseId, roundId }: SavedPick) =>
    void storage.setItem(COURSE_KEY, JSON.stringify({ courseId, roundId })).catch(() => undefined);

  let forgotten = false;
  const store = createStore<CourseState>()((set, get) => ({
    courseId: null,
    roundId: null,
    ready: false,
    pick: (courseId) => {
      set({ courseId });
      save(get());
    },
    enterRound: (roundId) => {
      if (roundId === get().roundId) return;
      set({ roundId, courseId: null });
      save(get());
    },
    forget: () => {
      forgotten = true;
      set({ courseId: null, roundId: null });
      void storage.removeItem(COURSE_KEY).catch(() => undefined);
    },
  }));
  void storage
    .getItem(COURSE_KEY)
    .then((raw) => {
      const saved = readPick(raw);
      const now = store.getState();
      if (!saved || forgotten || now.courseId !== null) return;
      if (now.roundId === null) store.setState(saved);
      else if (now.roundId === saved.roundId) store.setState({ courseId: saved.courseId });
    })
    .catch(() => undefined)
    .finally(() => store.setState({ ready: true }));
  return store;
}
