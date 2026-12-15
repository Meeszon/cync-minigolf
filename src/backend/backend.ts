import type { Course, CourseId } from '@/domain';
import type { OrderService, RedeemCoupon } from '@/order/types';
import type { KeyValueStorage, RoundService } from '@/round';
import type { StatsService } from '@/stats/types';

export interface RoundServiceSetup {
  /** Keeps what the phone needs across relaunches. */
  storage: KeyValueStorage;
  strokeCap: number;
  /** The venue's courses (PAR). */
  courses: () => readonly Course[];
  /** The phone's pick: the course the group plays until a ball is put on another's tee. */
  pickedCourse: () => CourseId | null;
}

export interface OrderServiceSetup {
  redeemCoupon: RedeemCoupon;
}

export interface StatsServiceSetup {
  /** The venue's courses where it has several (PAR); none where it has one. */
  courses: (venueId: string) => readonly CourseId[];
}

/** Makes the services the app talks to; screens and stores only see their interfaces. */
export interface Backend {
  roundService(setup: RoundServiceSetup): RoundService;
  orderService(setup: OrderServiceSetup): OrderService;
  statsService(setup: StatsServiceSetup): StatsService;
}
