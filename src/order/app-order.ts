import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { backend } from '@/backend';
import { roundStore } from '@/round/app-round';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { followRound } from './follow-round';
import { createOrderStore } from './order-store';
import { standingOf } from './table-hold';
import type { OrderState } from './types';

const venue = () => venues[useVenueStore.getState().venueId];
const couponOn = () => useVenueStore.getState().featureOverrides.coupon ?? venue().features.coupon;

export const orderStore = createOrderStore({
  service: backend.orderService({
    redeemCoupon: (joinCode) => roundStore.getState().redeemCoupon(joinCode),
  }),
  storage: AsyncStorage,
  taxPercent: () => venue().rules.salesTaxPercent,
  standing: () => standingOf(roundStore.getState()),
});

useVenueStore.subscribe(followRound(orderStore, roundStore, couponOn));

export function useOrder<T>(selector: (state: OrderState) => T): T {
  return useStore(orderStore, selector);
}
