import { createFakeNetwork } from '@/backend/fake-network';
import type { SendResult } from '@/round';
import { createManualScheduler } from '@/round/testing/manual-scheduler';

import { FAKE_MENU, createFakeOrderService } from './fake-order-service';
import { orderMoney } from './money';
import type { MenuItemId, OrderRequest, PaymentCard } from './types';

const card: PaymentCard = { id: 'c', brand: 'visa', last4: '4242', expires: '08/28' };

const request = (...freeItems: MenuItemId[]): OrderRequest => {
  const lines = [{ item: 'cola' as const, count: Math.max(1, freeItems.length) }];
  const money = orderMoney(FAKE_MENU, lines, freeItems, 8);
  const coupons = freeItems.map((_, i) => ({ id: `c${i + 1}`, roundId: 'round-1' }));
  return { lines, money, freeItems, table: null, hole: 1, card, coupons };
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
  it('declines one card, without redeeming the coupon', async () => {
    const { scheduler, service, controls, redeemCoupon } = setup();
    controls.declineNext(true);
    const first = service.place(request('cola'));
    scheduler.advance(600);
    await expect(first).resolves.toEqual({ ok: false, reason: 'declined' });
    expect(redeemCoupon).not.toHaveBeenCalled();
    expect(controls.card.getState().declineNext).toBe(false);
    const second = service.place(request('cola', 'cola'));
    scheduler.advance(600);
    await expect(second).resolves.toMatchObject({ ok: true });
    expect(redeemCoupon.mock.calls).toEqual([[['c1', 'c2']]]);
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
