import type { OrderStore } from '@/order/order-store';
import type { RoundStore } from '@/round/round-store';
import type { KeyValueStorage } from '@/round/storage';
import type { StatsStore } from '@/stats/stats-store';
import type { CourseStore } from '@/venue/course-store';
import type { VenueId } from '@/venue/types';

export const VISIT_VENUE_KEY = 'visit.venue';
const VISIT_RECEIPT_KEY = 'visit.receipt';

export interface VisitStores {
  rounds: RoundStore;
  orders: OrderStore;
  courses: CourseStore;
  stats: StatsStore;
  storage: KeyValueStorage;
}

async function forgetVisit({ orders, stats, storage }: VisitStores) {
  orders.getState().clear();
  await stats.forget();
  await storage.removeItem(VISIT_VENUE_KEY);
  await storage.removeItem(VISIT_RECEIPT_KEY);
}

export async function wipeVisit(stores: VisitStores) {
  await stores.rounds.getState().leave();
  stores.courses.getState().forget();
  await forgetVisit(stores);
}

export function followVisitVenue(
  stores: VisitStores,
  wear: (venue: VenueId) => void,
  { visitPerReceipt = false } = {},
) {
  let joining = Promise.resolve();
  stores.rounds.subscribe(({ round }, was) => {
    if (!round || round.id === was.round?.id) return;
    const { venue, joinCode } = round;
    wear(venue);
    joining = joining
      .then(async () => {
        const { storage } = stores;
        const visit = await storage.getItem(VISIT_VENUE_KEY);
        const receipt = await storage.getItem(VISIT_RECEIPT_KEY);
        const elsewhere = visit !== venue || (visitPerReceipt && receipt !== joinCode);
        if (visit !== null && elsewhere) await forgetVisit(stores);
        await storage.setItem(VISIT_VENUE_KEY, venue);
        await storage.setItem(VISIT_RECEIPT_KEY, joinCode);
      })
      .catch(() => undefined);
  });
}
