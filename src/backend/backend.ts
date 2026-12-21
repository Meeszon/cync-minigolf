import type { Course, CourseId } from '@/domain';
import type { OrderService, RedeemCoupon } from '@/order/types';
import type { KeyValueStorage, RoundService } from '@/round';
import type { StatsService } from '@/stats/types';
import type { VenueId } from '@/venue/types';

export interface RoundServiceSetup {
  storage: KeyValueStorage;
  strokeCap: number;
  courses: (venue: VenueId) => readonly Course[];
  pickedCourse: () => CourseId | null;
}

export interface OrderServiceSetup {
  redeemCoupon: RedeemCoupon;
}

export interface StatsServiceSetup {
  courses: (venueId: string) => readonly CourseId[];
}

export interface Backend {
  roundService(setup: RoundServiceSetup): RoundService;
  orderService(setup: OrderServiceSetup): OrderService;
  statsService(setup: StatsServiceSetup): StatsService;
}
