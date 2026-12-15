import { PrimaryButton } from '@/components/buttons/primary-button';
import { Sheet } from '@/components/sheet/sheet';
import { ThemedText } from '@/components/themed-text';
import { useOrder } from '@/order/app-order';
import { cardLabel } from '@/order/card';
import { menuOf } from '@/order/menu';

import { LineRows, Rule, SumRows, TotalRow } from './money-rows';
import { receiptView } from './receipt-view';
import { SheetBox, SheetStack } from '@/components/sheet/sheet-parts';
import { useKept } from './use-kept';

/** The last order's. */
export function ReceiptSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const menu = useOrder(menuOf);
  const current = useOrder((s) => s.tab);
  const tab = useKept(current, current !== null);
  const order = tab?.orders.at(-1);
  if (!tab || !order) return null;
  const view = receiptView(menu, order);
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel="Receipt">
      <SheetStack title="Receipt" line={view.when}>
        <SheetBox note={`On your tab · ${cardLabel(tab.card)}`}>
          <LineRows lines={view.lines} />
          <Rule />
          <SumRows sums={view.sums} />
          <Rule />
          <TotalRow label="Total">
            <ThemedText variant="sheetHeading">{view.total}</ThemedText>
          </TotalRow>
        </SheetBox>
        <PrimaryButton label="Done" onPress={onClose} />
      </SheetStack>
    </Sheet>
  );
}
