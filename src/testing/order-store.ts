import { backend } from '@/backend';
import { memoryStorage } from '@/round/storage';
import { createOrderStore } from '@/order/order-store';
import type { OrderService } from '@/order/types';

type Answer<T> = (result: T) => void;
type Placed = Awaited<ReturnType<OrderService['place']>>;
type Closed = Awaited<ReturnType<OrderService['closeTab']>>;

export function testOrderStore() {
  let answerPlace: Answer<Placed> = () => undefined;
  let answerClose: Answer<Closed> = () => undefined;
  const service: OrderService = {
    ...backend.orderService({ redeemCoupon: async () => ({ ok: true }) }),
    place: () =>
      new Promise((resolve) => {
        answerPlace = resolve;
      }),
    closeTab: () =>
      new Promise((resolve) => {
        answerClose = resolve;
      }),
    onDelivered: () => () => undefined,
  };
  const store = createOrderStore({ service, storage: memoryStorage(), taxPercent: () => 8 });
  return {
    store,
    placed: (result: Placed) => answerPlace(result),
    paid: (result: Closed) => answerClose(result),
  };
}
