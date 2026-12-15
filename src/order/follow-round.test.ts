import { createRoundStore } from '@/round';
import { memoryStorage } from '@/round/storage';
import { setupSimulator } from '@/round/testing/simulator-setup';
import { settle } from '@/testing/settle';

import { createFakeOrderService } from './fake-order-service';
import { followRound } from './follow-round';
import { createOrderStore } from './order-store';
import { standingOf } from './table-hold';

function setup() {
  const { service, controls, round, scheduler } = setupSimulator({ ballCount: 2 });
  const roundStorage = memoryStorage();
  const orderStorage = memoryStorage();
  const features = { coupon: true };

  const launch = () => {
    const rounds = createRoundStore({ service, storage: roundStorage, rules: { strokeCap: 9 } });
    const bar = createFakeOrderService({
      redeemCoupon: () => rounds.getState().redeemCoupon(),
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
  const tee = (ball: string, hole: number) => controls.sense({ type: 'ballAtTee', ball, hole });
  const ace = (ball: string, hole: number) => {
    tee(ball, hole);
    controls.sense({ type: 'ballHoled', ball, hole });
  };
  return { launch, round, controls, features, mine, other, tee, ace };
}

async function playing() {
  const all = setup();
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
    expect(orders.getState().round).toEqual({ hole: 1, coupon: false });
    ace(mine, 1);
    ace(other, 1);
    expect(orders.getState().round).toEqual({ hole: 2, coupon: true });
    await rounds.getState().setEnteredRound(false);
    expect(orders.getState().round).toBeNull();
    await rounds.getState().setEnteredRound(true);
    controls.endRound('desk');
    expect(orders.getState().round).toBeNull();
  });

  it('has a coupon only while unused and with the feature on', async () => {
    const { rounds, orders, features, refresh, mine, ace } = await playing();
    ace(mine, 1);
    features.coupon = false;
    refresh();
    expect(orders.getState().round?.coupon).toBe(false);
    features.coupon = true;
    refresh();
    expect(orders.getState().round?.coupon).toBe(true);
    await rounds.getState().redeemCoupon();
    expect(orders.getState().round?.coupon).toBe(false);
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
    expect(orders.getState()).toMatchObject({ table: 12, tableMark: { joinCode: null } });
  });
});
