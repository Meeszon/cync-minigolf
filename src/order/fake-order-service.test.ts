import { createFakeNetwork } from '@/backend/fake-network';
import type { SendResult } from '@/round';
import { createManualScheduler } from '@/round/testing/manual-scheduler';

import { FAKE_MENU, createFakeOrderService } from './fake-order-service';
import { orderMoney } from './money';
import type { MenuItemId, OrderRequest, PaymentCard } from './types';

const card: PaymentCard = { id: 'c', brand: 'visa', last4: '4242', expires: '08/28' };

const settle = () => new Promise((resolve) => setImmediate(resolve));

const request = (freeItem: MenuItemId | null = null): OrderRequest => {
  const lines = [{ item: 'cola' as const, count: 1 }];
  const money = orderMoney(FAKE_MENU, lines, freeItem, 8);
  return { lines, money, freeItem, table: null, hole: 1, card };
};

function setup(redeemed: SendResult = { ok: true }) {
  const scheduler = createManualScheduler();
  const network = createFakeNetwork();
  const redeemCoupon = jest.fn(async () => redeemed);
  const { service, controls } = createFakeOrderService({
    redeemCoupon,
    network,
    scheduler,
    now: scheduler.now,
  });
  return { scheduler, network, redeemCoupon, service, controls };
}

describe('the fake bar', () => {
  it('gives the menu, and keeps a typed number to itself', async () => {
    const { service } = setup();
    await expect(service.menu()).resolves.toBe(FAKE_MENU);
    const entry = { number: '5555 4444 3333 1111', expires: '09/29', cvc: '987', zip: '10001' };
    const added = await service.addCard(entry);
    expect(added).toEqual({
      ok: true,
      card: { id: expect.any(String), brand: 'mastercard', last4: '1111', expires: '09/29' },
    });
    await expect(service.addCard({ ...entry, cvc: '' })).resolves.toEqual({
      ok: false,
      reason: 'declined',
    });
  });

  it('takes 1100 ms, 600 when it is free', async () => {
    const { scheduler, service } = setup();
    const done = jest.fn();
    void service.place(request()).then(done);
    void service.place(request('cola')).then(done);
    scheduler.advance(599);
    await settle();
    expect(done).not.toHaveBeenCalled();
    scheduler.advance(1);
    await settle();
    expect(done).toHaveBeenCalledTimes(1);
    scheduler.advance(500);
    await settle();
    expect(done).toHaveBeenCalledTimes(2);
  });

  it('declines one card, without redeeming the coupon', async () => {
    const { scheduler, service, controls, redeemCoupon } = setup();
    controls.declineNext(true);
    const first = service.place(request('cola'));
    scheduler.advance(600);
    await expect(first).resolves.toEqual({ ok: false, reason: 'declined' });
    expect(redeemCoupon).not.toHaveBeenCalled();
    expect(controls.card.getState().declineNext).toBe(false);
    const second = service.place(request('cola'));
    scheduler.advance(600);
    await expect(second).resolves.toMatchObject({ ok: true });
    expect(redeemCoupon).toHaveBeenCalledTimes(1);
  });

  it('leaves the coupon alone for an order without a free drink', async () => {
    const { scheduler, service, redeemCoupon } = setup();
    const placed = service.place(request());
    scheduler.advance(1100);
    await placed;
    expect(redeemCoupon).not.toHaveBeenCalled();
  });

  it.each([
    ['noCoupon', 'couponUsed'],
    ['alreadyRedeemed', 'couponUsed'],
    ['unreachable', 'unreachable'],
  ] as const)('turns %s into %s', async (reason, refused) => {
    const { scheduler, service } = setup({ ok: false, reason });
    const placed = service.place(request('cola'));
    scheduler.advance(600);
    await expect(placed).resolves.toEqual({ ok: false, reason: refused });
    expect(scheduler.pending()).toBe(0);
  });

  it('brings an order out once, 9 s later or now', async () => {
    const { scheduler, service, controls } = setup();
    const brought = jest.fn();
    service.onDelivered(brought, []);
    const place = async () => {
      const placed = service.place(request());
      scheduler.advance(1100);
      const result = await placed;
      return result.ok ? result.id : null;
    };
    const first = await place();
    scheduler.advance(8999);
    expect(brought).not.toHaveBeenCalled();
    scheduler.advance(1);
    expect(brought.mock.calls).toEqual([[first]]);
    const second = await place();
    controls.deliverNow();
    scheduler.advance(20_000);
    expect(brought.mock.calls).toEqual([[first], [second]]);
  });

  it('goes on with orders from before a relaunch', () => {
    const { scheduler, service } = setup();
    scheduler.advance(10_000);
    const brought = jest.fn();
    service.onDelivered(brought, [
      { id: 'late', at: 0 },
      { id: 'recent', at: 6000 },
    ]);
    scheduler.advance(0);
    expect(brought.mock.calls).toEqual([['late']]);
    scheduler.advance(5000);
    expect(brought.mock.calls).toEqual([['late'], ['recent']]);
  });

  describe('offline', () => {
    it('charges nothing and says it could not be reached', async () => {
      const { scheduler, network, service } = setup();
      network.setState({ online: false });
      const placed = service.place(request());
      const closed = service.closeTab({ card, orders: [] }, 0);
      scheduler.runAll();
      await expect(placed).resolves.toEqual({ ok: false, reason: 'unreachable' });
      await expect(closed).resolves.toEqual({ ok: false, reason: 'unreachable' });
    });

    it('charges nothing when the connection drops during the payment', async () => {
      const { scheduler, network, service } = setup();
      const placed = service.place(request());
      network.setState({ online: false });
      scheduler.runAll();
      await expect(placed).resolves.toEqual({ ok: false, reason: 'unreachable' });
    });

    it('gives no menu', async () => {
      const { scheduler, network, service } = setup();
      network.setState({ online: false });
      const menu = service.menu();
      scheduler.runAll();
      await expect(menu).rejects.toThrow();
    });
  });
});
