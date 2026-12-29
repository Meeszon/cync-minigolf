import { createRoundStore } from '@/round';
import { memoryStorage } from '@/round/storage';
import { setupSimulator } from '@/round/testing/simulator-setup';
import { settle } from '@/testing/settle';
import type { VenueId } from '@/venue/types';

import { createFakeOrderService } from './fake-order-service';
import { followRound } from './follow-round';
import { createOrderStore } from './order-store';
import { standingOf } from './table-hold';

const visa = { number: '4242 4242 4242 4242', expires: '08/98', cvc: '123', zip: '10001' };

function setup(venue?: VenueId) {
  const { service, controls, round, scheduler } = setupSimulator({ ballCount: 2, venue });
  const roundStorage = memoryStorage();
  const orderStorage = memoryStorage();
  const features = { coupon: true };

  const launch = () => {
    const rounds = createRoundStore({ service, storage: roundStorage, rules: { strokeCap: 9 } });
    const bar = createFakeOrderService({
      redeemCoupon: (coupons) => rounds.getState().redeemCoupon(coupons),
      scheduler,
    });
    const orders = createOrderStore({
      service: bar.service,
      storage: orderStorage,
      taxPercent: () => 8,
      standing: () => standingOf(rounds.getState()),
    });
    return { rounds, orders, refresh: followRound(orders, rounds, () => features.coupon) };
  };
  const [mine, other] = round.balls.map((ball) => ball.id);
  const [mineColor, otherColor] = round.balls.map((ball) => ball.colorName);
  const tee = (ball: string, hole: number) => controls.sense({ type: 'ballAtTee', ball, hole });
  const ace = (ball: string, hole: number) => {
    tee(ball, hole);
    controls.sense({ type: 'ballHoled', ball, hole });
  };
  return {
    launch,
    round,
    controls,
    scheduler,
    features,
    mine,
    other,
    mineColor,
    otherColor,
    tee,
    ace,
  };
}

async function playing(venue?: VenueId) {
  const all = setup(venue);
  const app = all.launch();
  await app.orders.ready;
  await app.rounds.getState().join(all.round.joinCode);
  await app.rounds.getState().claimBall(all.mine);
  await app.rounds.getState().setEnteredRound(true);
  return { ...all, ...app };
}

describe('following the round', () => {
  it('has a round from going on to it until it ends', async () => {
    const { rounds, orders, controls, mine, other, ace } = await playing();
    expect(orders.getState().round).toEqual({ hole: 1 });
    ace(mine, 1);
    ace(other, 1);
    expect(orders.getState().round).toEqual({ hole: 2 });
    await rounds.getState().setEnteredRound(false);
    expect(orders.getState().round).toBeNull();
    await rounds.getState().setEnteredRound(true);
    controls.endRound('desk');
    expect(orders.getState().round).toBeNull();
  });

  it('offers every unused coupon, with the feature on', async () => {
    const all = await playing();
    const { rounds, orders, features, refresh, mine, other, ace, round } = all;
    const { mineColor, otherColor } = all;
    ace(mine, 1);
    ace(other, 1);
    const [first, second] = rounds.getState().game!.coupons.map((c) => c.id);
    features.coupon = false;
    refresh();
    expect(orders.getState().coupons).toEqual([]);
    features.coupon = true;
    refresh();
    expect(orders.getState().coupons).toEqual([
      { id: first, roundId: round.id, colorName: mineColor },
      { id: second, roundId: round.id, colorName: otherColor },
    ]);
    await rounds.getState().redeemCoupon([first]);
    expect(orders.getState().coupons).toEqual([
      { id: second, roundId: round.id, colorName: otherColor },
    ]);
  });

  it('keeps the coupons into the next round, and spends them all on one order', async () => {
    const { rounds, orders, controls, scheduler, mine, mineColor, ace, round } = await playing();
    ace(mine, 1);
    const [earlier] = rounds.getState().game!.coupons;
    controls.endRound('desk');
    await rounds.getState().leave();
    expect(orders.getState().coupons).toEqual([
      { id: earlier.id, roundId: round.id, colorName: mineColor },
    ]);

    const next = controls.startRound({ ballCount: 2 });
    await rounds.getState().join(next.joinCode);
    await rounds.getState().claimBall(next.balls[0].id);
    await rounds.getState().setEnteredRound(true);
    controls.sense({ type: 'ballAtTee', ball: next.balls[0].id, hole: 1 });
    controls.sense({ type: 'ballHoled', ball: next.balls[0].id, hole: 1 });
    const [later] = rounds.getState().game!.coupons;
    expect(orders.getState().coupons.map((c) => c.id)).toEqual([earlier.id, later.id]);

    await orders.getState().addCard(visa);
    orders.getState().add('cola');
    orders.getState().add('beer');
    const placed = orders.getState().place();
    scheduler.runAll();
    await expect(placed).resolves.toBe(true);
    expect(orders.getState().tab?.orders[0]).toMatchObject({ freeItems: ['beer', 'cola'] });
    expect(orders.getState().coupons).toEqual([]);
  });

  it('keeps the tab and an unused coupon, in its colour, into a day pass’s next round and a relaunch', async () => {
    const { launch, rounds, orders, scheduler, mine, mineColor, ace, round } = await playing('par');
    await orders.getState().addCard(visa);
    orders.getState().add('cola');
    const placed = orders.getState().place();
    scheduler.runAll();
    await expect(placed).resolves.toBe(true);
    ace(mine, 1);
    const [coupon] = rounds.getState().game!.coupons;

    await expect(rounds.getState().playNextRound()).resolves.toEqual({ ok: true });
    expect(rounds.getState().round).toMatchObject({ joinCode: round.joinCode });
    expect(rounds.getState().round?.id).not.toBe(round.id);
    expect(orders.getState().tab?.orders).toHaveLength(1);
    const kept = [{ id: coupon.id, roundId: round.id, colorName: mineColor }];
    expect(orders.getState().coupons).toEqual(kept);
    await settle();

    const next = launch();
    await next.orders.ready;
    expect(next.orders.getState().coupons).toEqual(kept);
    await next.rounds.getState().resume();
    expect(next.orders.getState().coupons).toEqual(kept);
  });

  it('gives a coupon saved without a colour its earner’s, while the round is there', async () => {
    const { rounds, orders, refresh, mine, mineColor, ace, round } = await playing();
    ace(mine, 1);
    const [{ id }] = rounds.getState().game!.coupons;
    orders.getState().setCoupons([{ id, roundId: round.id }]);
    expect(orders.getState().coupons[0].colorName).toBeUndefined();
    refresh();
    expect(orders.getState().coupons).toEqual([{ id, roundId: round.id, colorName: mineColor }]);
  });

  it('lets go of the table on the next tee', async () => {
    const { orders, mine, other, tee, ace } = await playing();
    ace(mine, 1);
    orders.getState().setTable(12);
    ace(other, 1);
    tee(other, 2);
    expect(orders.getState().table).toBe(12);
    tee(mine, 2);
    expect(orders.getState()).toMatchObject({ table: null, tableMark: null });
  });

  it.each(['before', 'after'])(
    'keeps a table set %s a relaunch through the replay',
    async (when) => {
      const { launch, orders, mine, other, tee, ace } = await playing();
      ace(mine, 1);
      ace(other, 1);
      tee(mine, 2);
      if (when === 'before') orders.getState().setTable(12);
      await settle();

      const next = launch();
      if (when === 'after') next.orders.getState().setTable(12);
      await Promise.all([next.orders.ready, next.rounds.getState().resume()]);
      expect(next.rounds.getState().joinStatus).toBe('joined');
      expect(next.orders.getState().table).toBe(12);
      tee(mine, 3);
      expect(next.orders.getState().table).toBeNull();
    },
  );

  it('starts the table over after leaving, as a join code can come back', async () => {
    const { rounds, orders, mine, ace } = await playing();
    ace(mine, 1);
    orders.getState().setTable(12);
    await rounds.getState().leave();
    expect(orders.getState()).toMatchObject({ table: 12, tableMark: { roundId: null } });
  });
});
