import type { OrderStore } from '@/order/order-store';
import type { RoundStore } from '@/round/round-store';
import type { StatsStore } from '@/stats/stats-store';
import type { CourseStore } from '@/venue/course-store';

export interface VisitStores {
  rounds: RoundStore;
  orders: OrderStore;
  courses: CourseStore;
  stats: StatsStore;
}

export async function wipeVisit({ rounds, orders, courses, stats }: VisitStores) {
  orders.getState().clear();
  await rounds.getState().leave();
  courses.getState().forget();
  await stats.forget();
}
