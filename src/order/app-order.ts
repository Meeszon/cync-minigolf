// Until the backend exists, the bar is a fake (docs/screens/order.md).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { roundStore } from '@/round/app-round';
import { useVenueStore } from '@/venue/venue-store';
import { venues } from '@/venue/venues';

import { createFakeOrderService } from './fake-order-service';
import { followRound } from './follow-round';
import { createOrderStore } from './order-store';
import { standingOf } from './table-hold';
import type { OrderState } from './types';

const venue = () => venues[useVenueStore.getState().venueId];
const couponOn = () => useVenueStore.getState().featureOverrides.coupon ?? venue().features.coupon;

const bar = createFakeOrderService({ redeemCoupon: () => roundStore.getState().redeemCoupon() });

export const orderControls = bar.controls;

export const orderStore = createOrderStore({
  service: bar.service,
  storage: AsyncStorage,
  taxPercent: () => venue().rules.salesTaxPercent,
  standing: () => standingOf(roundStore.getState()),
});

useVenueStore.subscribe(followRound(orderStore, roundStore, couponOn));

export function useOrder<T>(selector: (state: OrderState) => T): T {
  return useStore(orderStore, selector);
}
