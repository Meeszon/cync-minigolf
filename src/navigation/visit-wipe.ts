import type { OrderStore } from '@/order/order-store';
import type { RoundStore } from '@/round/round-store';
import type { CourseStore } from '@/venue/course-store';

export interface VisitStores {
  rounds: RoundStore;
  orders: OrderStore;
  courses: CourseStore;
}

export async function wipeVisit({ rounds, orders, courses }: VisitStores) {
  orders.getState().clear();
  await rounds.getState().leave();
  courses.getState().forget();
}
