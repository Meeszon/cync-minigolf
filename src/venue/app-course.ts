import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { createCourseStore, type CourseState } from './course-store';

export const courseStore = createCourseStore(AsyncStorage);

export function useCourse<T>(selector: (state: CourseState) => T): T {
  return useStore(courseStore, selector);
}
