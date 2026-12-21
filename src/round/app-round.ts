import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { backend } from '@/backend';
import { followFinishedRounds } from '@/stats/app-stats';
import { courseStore } from '@/venue/app-course';
import { roundCourses } from '@/venue/course';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { followCourse } from './follow-course';
import { createRoundStore, type RoundState } from './round-store';

const venue = () => venues[useVenueStore.getState().venueId];
const venueRules = () => venue().rules;
const pickedCourse = () => courseStore.getState().courseId;

export const roundStore = createRoundStore({
  service: backend.roundService({
    storage: AsyncStorage,
    strokeCap: venueRules().strokeCap,
    courses: (id) => roundCourses(venues[id]),
    pickedCourse,
  }),
  storage: AsyncStorage,
  rules: venueRules(),
  pickedCourse: pickedCourse(),
});

useVenueStore.subscribe(() => roundStore.getState().setRules(venueRules()));

followCourse(roundStore, courseStore);
followFinishedRounds(roundStore);

export function useRound<T>(selector: (state: RoundState) => T): T {
  return useStore(roundStore, selector);
}
