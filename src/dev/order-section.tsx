import { useStore } from 'zustand';

import { orderStore, useOrder } from '@/order/app-order';

import { DevAction, DevActions, DevRow, DevSection, DevSwitch } from './dev-ui';
import { orderControls } from './fake-controls';

const DEV_TABLE = 12;
const DEV_CARD = { number: '4242 4242 4242 4242', expires: '12/30', cvc: '123', zip: '10001' };

export function OrderSection() {
  const orders = useOrder((s) => s.tab?.orders.length ?? 0);
  const preparing = useOrder((s) => s.tab?.orders.some((order) => !order.delivered) ?? false);
  const table = useOrder((s) => s.table);
  const busy = useOrder((s) => s.placing || s.closing);
  const declineNext = useStore(orderControls.card, (s) => s.declineNext);
  const tab = orders > 0 ? `tab ${orders}` : 'no tab';

  return (
    <DevSection title="Order" detail={table === null ? tab : `${tab} · table ${table}`}>
      <DevActions first>
        <DevAction
          label="Deliver now"
          disabled={!preparing}
          onPress={() => orderControls.deliverNow()}
        />
        <DevAction
          label={`Set table ${DEV_TABLE}`}
          onPress={() => orderStore.getState().setTable(DEV_TABLE)}
        />
        <DevAction
          label="Add a test card"
          disabled={busy}
          onPress={() => void orderStore.getState().addCard(DEV_CARD)}
        />
        <DevAction
          tone="danger"
          label="Clear order data"
          disabled={busy}
          onPress={() => orderStore.getState().clear()}
        />
      </DevActions>
      <DevRow label="Decline the next card" detail="Once, for an order or closing the tab">
        <DevSwitch
          accessibilityLabel="Decline the next card"
          value={declineNext}
          onChange={orderControls.declineNext}
        />
      </DevRow>
    </DevSection>
  );
}
