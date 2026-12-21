import { router } from 'expo-router';
import { Keyboard } from 'react-native';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { orderStore } from '@/order/app-order';
import { roundStore } from '@/round/app-round';
import { statsStore } from '@/stats/app-stats';
import { courseStore } from '@/venue/app-course';

import { takeJoinLink } from './join-link';
import { closeOrder } from './order-page';
import { wipeVisit } from './visit-wipe';

const visit = createStore(() => ({ count: 0 }));

export const useVisit = () => useStore(visit, (state) => state.count);

export async function startNewVisit() {
  closeOrder();
  Keyboard.dismiss();
  takeJoinLink();
  router.dismissTo('/');
  await wipeVisit({
    rounds: roundStore,
    orders: orderStore,
    courses: courseStore,
    stats: statsStore,
  });
  visit.setState(({ count }) => ({ count: count + 1 }));
}
