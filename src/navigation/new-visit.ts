import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Keyboard } from 'react-native';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { orderStore } from '@/order/app-order';
import { roundStore } from '@/round/app-round';
import { statsStore } from '@/stats/app-stats';
import { courseStore } from '@/venue/app-course';
import { useVenueStore } from '@/venue/venue-store';

import { takeJoinLink } from './join-link';
import { closeOrder } from './order-page';
import { followVisitVenue, wipeVisit } from './visit-wipe';

const visit = createStore(() => ({ count: 0 }));

const visitStores = {
  rounds: roundStore,
  orders: orderStore,
  courses: courseStore,
  stats: statsStore,
  storage: AsyncStorage,
};

followVisitVenue(visitStores, (venue) => useVenueStore.getState().setVenueId(venue), {
  visitPerReceipt: process.env.EXPO_PUBLIC_DEMO === '1',
});

export const useVisit = () => useStore(visit, (state) => state.count);

export const resumeVisit = () => roundStore.getState().resume();

export async function startNewVisit() {
  closeOrder();
  Keyboard.dismiss();
  takeJoinLink();
  router.dismissTo('/');
  await wipeVisit(visitStores);
  visit.setState(({ count }) => ({ count: count + 1 }));
}
