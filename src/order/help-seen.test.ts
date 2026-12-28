import { memoryStorage } from '@/round/storage';
import { settle } from '@/testing/settle';

import { createFakeOrderService } from './fake-order-service';
import { createOrderStore } from './order-store';

const HOUR = 3_600_000;
const { service } = createFakeOrderService({ redeemCoupon: async () => ({ ok: true }) });

it("remembers that Order's help was seen through a relaunch, not on another day", async () => {
  const storage = memoryStorage();
  const launchAt = async (time: number) => {
    const store = createOrderStore({ service, storage, taxPercent: () => 8, now: () => time });
    await store.ready;
    return store.getState();
  };

  const first = await launchAt(0);
  expect(first.helpSeen).toBe(false);
  first.seeHelp();
  await settle();

  expect((await launchAt(HOUR)).helpSeen).toBe(true);
  expect((await launchAt(13 * HOUR)).helpSeen).toBe(false);
});
