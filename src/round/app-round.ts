import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { backend } from '@/backend';
import { followFinishedRounds } from '@/stats/app-stats';
import { courseStore } from '@/venue/app-course';
import { roundCourses } from '@/venue/course';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createRoundStore, type RoundState } from './round-store';

const venue = () => venues[useVenueStore.getState().venueId];
const venueRules = () => venue().rules;
const pickedCourse = () => courseStore.getState().courseId;

export const roundStore = createRoundStore({
  service: backend.roundService({
    storage: AsyncStorage,
    strokeCap: venueRules().strokeCap,
    courses: () => roundCourses(venue()),
    pickedCourse,
  }),
  storage: AsyncStorage,
  rules: venueRules(),
  pickedCourse: pickedCourse(),
});

useVenueStore.subscribe(() => roundStore.getState().setRules(venueRules()));

// The pick shows a course until a ball lands on a tee; then the tee's course becomes the pick.
courseStore.subscribe(({ courseId }) => roundStore.getState().setPickedCourse(courseId));
roundStore.subscribe(({ round }, { round: was }) => {
  const id = round?.course.id;
  if (id && was?.course.id && id !== was.course.id && id !== pickedCourse()) {
    courseStore.getState().pick(id);
  }
});

followFinishedRounds(roundStore);

export function useRound<T>(selector: (state: RoundState) => T): T {
  return useStore(roundStore, selector);
}
