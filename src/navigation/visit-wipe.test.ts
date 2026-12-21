import { createFakeOrderService } from '@/order/fake-order-service';
import { followRound } from '@/order/follow-round';
import { ORDER_KEY, createOrderStore } from '@/order/order-store';
import { standingOf } from '@/order/table-hold';
import { createRoundStore } from '@/round';
import { followCourse } from '@/round/follow-course';
import { ENTERED_KEY, JOIN_CODE_KEY } from '@/round/round-store';
import { memoryStorage } from '@/round/storage';
import { setupSimulator } from '@/round/testing/simulator-setup';
import { PHONE_ROUNDS_KEY, createStatsStore } from '@/stats/stats-store';
import { settle } from '@/testing/settle';
import { COURSE_KEY, createCourseStore } from '@/venue/course-store';

import { wipeVisit } from './visit-wipe';

const visa = { number: '4242 4242 4242 4242', expires: '08/28', cvc: '123', zip: '10001' };

function setup() {
  const { service, controls, round, scheduler } = setupSimulator({ ballCount: 2 });
  const storage = memoryStorage();
  const launch = () => {
    const courses = createCourseStore(storage);
    const stats = createStatsStore(storage);
    const rounds = createRoundStore({ service, storage, rules: { strokeCap: 9 } });
    const orders = createOrderStore({
      service: createFakeOrderService({
        redeemCoupon: (coupons) => rounds.getState().redeemCoupon(coupons),
        scheduler,
      }).service,
      storage,
      taxPercent: () => 8,
      standing: () => standingOf(rounds.getState()),
    });
    followRound(orders, rounds, () => true);
    followCourse(rounds, courses);
    return { courses, rounds, orders, stats };
  };
  return { launch, controls, round, scheduler, storage };
}

describe('a new visit', () => {
  it('forgets the round, the order, the coupon, the course pick and the finished rounds, also after a relaunch', async () => {
    const { launch, controls, round, scheduler, storage } = setup();
    const { courses, rounds, orders, stats } = launch();
    await orders.ready;
    await rounds.getState().join(round.joinCode);
    const ball = round.balls[0].id;
    await rounds.getState().claimBall(ball);
    await rounds.getState().setEnteredRound(true);
    courses.getState().pick('slate');
    const now = Date.now();
    await stats.keep(
      { id: 'earlier', venueId: 'cync', joinCode: '1111', endedAt: now, players: [] },
      now,
    );
    controls.sense({ type: 'ballAtTee', hole: 1, ball });
    controls.sense({ type: 'ballHoled', hole: 1, ball });
    await orders.getState().addCard(visa);
    orders.getState().setTable(12);
    orders.getState().add('fries');
    const placed = orders.getState().place();
    scheduler.runAll();
    await placed;
    orders.getState().add('cola');
    expect(orders.getState()).toMatchObject({ table: 12, coupons: [{ joinCode: round.joinCode }] });

    await wipeVisit({ rounds, orders, courses, stats });
    await settle();

    const empty = { cart: [], cards: [], tab: null, table: null, coupons: [] };
    expect(rounds.getState()).toMatchObject({ joinStatus: 'idle', joinCode: null, game: null });
    expect(orders.getState()).toMatchObject(empty);
    expect(courses.getState()).toMatchObject({ courseId: null, roundId: null });
    expect(stats.getState().phoneRounds).toEqual([]);
    expect(storage.data.has(JOIN_CODE_KEY)).toBe(false);
    expect(storage.data.has(ENTERED_KEY)).toBe(false);
    expect(storage.data.has(COURSE_KEY)).toBe(false);
    expect(storage.data.has(PHONE_ROUNDS_KEY)).toBe(false);
    expect(JSON.parse(storage.data.get(ORDER_KEY)!)).toMatchObject(empty);

    const next = launch();
    await Promise.all([next.orders.ready, next.rounds.getState().resume()]);
    await settle();
    expect(next.rounds.getState().joinStatus).toBe('idle');
    expect(next.orders.getState()).toMatchObject(empty);
    expect(next.courses.getState().courseId).toBeNull();
    expect(next.stats.getState().phoneRounds).toEqual([]);
  });
});
