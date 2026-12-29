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
import type { VenueId } from '@/venue/types';

import { VISIT_VENUE_KEY, followVisitVenue, wipeVisit } from './visit-wipe';

const visa = { number: '4242 4242 4242 4242', expires: '08/98', cvc: '123', zip: '10001' };
const empty = { cart: [], cards: [], tab: null, table: null, coupons: [], helpSeen: false };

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
    return { courses, rounds, orders, stats, storage };
  };
  return { launch, controls, round, scheduler, storage };
}

type Visit = ReturnType<ReturnType<typeof setup>['launch']>;

async function holdTabAndCoupon(
  { rounds, orders }: Visit,
  { controls, scheduler }: ReturnType<typeof setup>,
) {
  const ball = rounds.getState().round!.balls[0].id;
  await rounds.getState().claimBall(ball);
  await rounds.getState().setEnteredRound(true);
  controls.sense({ type: 'ballAtTee', hole: 1, ball });
  controls.sense({ type: 'ballHoled', hole: 1, ball });
  await orders.getState().addCard(visa);
  orders.getState().setTable(12);
  orders.getState().add('fries');
  const placed = orders.getState().place();
  scheduler.runAll();
  await placed;
}

describe('a new visit', () => {
  it('forgets the round, the order, the coupon, the course pick and the finished rounds, also after a relaunch', async () => {
    const simulator = setup();
    const { round, storage, launch } = simulator;
    const visit = launch();
    const { courses, rounds, orders, stats } = visit;
    await orders.ready;
    await rounds.getState().join(round.joinCode);
    courses.getState().pick('slate');
    const now = Date.now();
    await stats.keep({ id: 'earlier', venueId: 'cync', endedAt: now, players: [] }, now);
    await holdTabAndCoupon(visit, simulator);
    orders.getState().add('cola');
    orders.getState().seeHelp();
    expect(orders.getState()).toMatchObject({ table: 12, coupons: [{ roundId: round.id }] });

    await wipeVisit(visit);
    await settle();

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

  it('forgets an order still on its way to the bar', async () => {
    const simulator = setup();
    const visit = simulator.launch();
    await visit.orders.ready;
    await visit.rounds.getState().join(simulator.round.joinCode);
    await holdTabAndCoupon(visit, simulator);
    visit.orders.getState().add('fries');
    const placed = visit.orders.getState().place();

    await wipeVisit(visit);
    simulator.scheduler.runAll();
    await placed;

    expect(visit.orders.getState()).toMatchObject({ ...empty, placing: false, round: null });
  });
});

describe('joining a round', () => {
  const joinAt = async ({ rounds }: Visit, simulator: ReturnType<typeof setup>, venue: VenueId) => {
    const { joinCode } = simulator.controls.startRound({ ballCount: 2, venue });
    await rounds.getState().leave();
    await rounds.getState().join(joinCode);
    await settle();
  };

  it("wears the round's venue, keeps the tab and coupon at the same venue and wipes them at another", async () => {
    const simulator = setup();
    const visit = simulator.launch();
    const worn: VenueId[] = [];
    followVisitVenue(visit, (venue) => worn.push(venue));
    await visit.orders.ready;

    await joinAt(visit, simulator, 'par');
    await holdTabAndCoupon(visit, simulator);
    visit.orders.getState().seeHelp();
    await joinAt(visit, simulator, 'par');
    expect(visit.orders.getState().tab).not.toBeNull();
    expect(visit.orders.getState().coupons).not.toHaveLength(0);
    expect(visit.orders.getState().helpSeen).toBe(true);

    await joinAt(visit, simulator, 'tapins');
    expect(visit.orders.getState()).toMatchObject(empty);
    expect(visit.rounds.getState()).toMatchObject({
      joinStatus: 'joined',
      round: { venue: 'tapins' },
    });
    expect(worn).toEqual(['par', 'par', 'tapins']);
    expect(simulator.storage.data.get(VISIT_VENUE_KEY)).toBe('tapins');
  });

  describe('in demo mode', () => {
    const demoVisit = async () => {
      const simulator = setup();
      const visit = simulator.launch();
      followVisitVenue(visit, () => undefined, { visitPerReceipt: true });
      await visit.orders.ready;
      await joinAt(visit, simulator, 'par');
      await holdTabAndCoupon(visit, simulator);
      const now = Date.now();
      await visit.stats.keep({ id: 'mine', venueId: 'par', endedAt: now, players: [] }, now);
      await settle();
      return { simulator, visit };
    };
    const held = { tab: { orders: [{}] }, coupons: [{}] };

    it('starts a new visit for another receipt at the same venue', async () => {
      const { simulator, visit } = await demoVisit();
      await joinAt(visit, simulator, 'par');
      expect(visit.orders.getState()).toMatchObject(empty);
      expect(visit.stats.getState().phoneRounds).toEqual([]);
      expect(visit.rounds.getState()).toMatchObject({ joinStatus: 'joined' });
    });

    it('keeps the visit for the same receipt again and for Play another round', async () => {
      const { visit } = await demoVisit();
      const code = visit.rounds.getState().joinCode!;
      await visit.rounds.getState().leave();
      await visit.rounds.getState().join(code);
      await settle();
      expect(visit.orders.getState()).toMatchObject(held);

      await expect(visit.rounds.getState().playNextRound()).resolves.toEqual({ ok: true });
      await settle();
      expect(visit.orders.getState()).toMatchObject(held);
      expect(visit.stats.getState().phoneRounds).toHaveLength(1);
    });

    it('after a relaunch keeps the visit, and still starts a new one for another receipt', async () => {
      const { simulator } = await demoVisit();
      const next = simulator.launch();
      followVisitVenue(next, () => undefined, { visitPerReceipt: true });
      await Promise.all([next.orders.ready, next.rounds.getState().resume()]);
      await settle();
      expect(next.orders.getState()).toMatchObject(held);

      await joinAt(next, simulator, 'par');
      expect(next.orders.getState()).toMatchObject(empty);
    });
  });
});
