import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { formatMoney } from '@/format';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { ThemedText } from '@/components/themed-text';
import { useOrder } from '@/order/app-order';
import { cardLabel } from '@/order/card';
import { menuOf } from '@/order/menu';
import { tabMoney } from '@/order/money';
import type { ClosedTab, OrderRejection, Tab } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { BusyButton } from './busy-button';
import { LineRows, Rule, SumRows, TotalRow } from './money-rows';
import { orderSheetLayout as layout } from './order-sheets-layout';
import { RefusedNote } from './refused-note';
import { QuietButton, SheetBox, SheetButtons, SheetStack } from '@/components/sheet/sheet-parts';
import { ShimmerText } from './shimmer-text';
import { closedView, closingView, tabGroups, tipOptions, type TabGroup } from './tab-view';
import { TickingNumber } from './ticking-number';
import { TipChips } from './tip-chips';

interface OpenTabProps {
  tab: Tab;
  onCloseTab: () => void;
  onKeep: () => void;
}

export function OpenTab({ tab, onCloseTab, onKeep }: OpenTabProps) {
  const copy = useCopy().order;
  const menu = useOrder(menuOf);
  return (
    <SheetStack title={copy.tab.title} line={copy.tab.on(cardLabel(tab.card))}>
      <SheetBox>
        <View style={styles.groups}>
          {tabGroups(menu, tab).map((group) => (
            <OrderGroup key={group.id} group={group} />
          ))}
        </View>
        <Rule />
        <TotalRow label={copy.sums.soFarWithTax} light>
          <ThemedText variant="orderSum">{formatMoney(tabMoney(tab).total)}</ThemedText>
        </TotalRow>
      </SheetBox>
      <SheetButtons>
        <PrimaryButton label={copy.tab.close} onPress={onCloseTab} testID="tab-close" />
        <QuietButton label={copy.tab.keep} onPress={onKeep} />
      </SheetButtons>
    </SheetStack>
  );
}

function OrderGroup({ group }: { group: TabGroup }) {
  const copy = useCopy().order;
  const theme = useTheme();
  const quiet = theme.colors.textSecondary;
  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <ThemedText variant="couponLine" color={quiet} numberOfLines={1} style={styles.time}>
          {group.time}
        </ThemedText>
        {group.delivered ? (
          <ThemedText variant="couponLine" color={quiet}>
            {copy.tab.delivered}
          </ThemedText>
        ) : (
          <ShimmerText variant="couponLine">{copy.preparing}</ShimmerText>
        )}
      </View>
      <LineRows lines={group.lines} />
    </View>
  );
}

interface ClosingTabProps {
  tab: Tab;
  tip: number;
  paying: boolean;
  refused: OrderRejection | null;
  onTip: (percent: number) => void;
  onPay: () => void;
  onCards: () => void;
  onBack: () => void;
}

export function ClosingTab(props: ClosingTabProps) {
  const { tab, tip, paying, refused, onTip, onPay, onCards, onBack } = props;
  const copy = useCopy().order;
  const view = closingView(tab, tip);
  const total = formatMoney(view.total);
  return (
    <SheetStack title={copy.closing.title} line={copy.closing.line}>
      <TipChips options={tipOptions(tab)} picked={tip} onPick={onTip} />
      <SheetBox>
        <SumRows sums={view.sums} />
        <Rule />
        <TotalRow label={copy.sums.total}>
          <TickingNumber value={view.total} text={total} variant="sheetHeading" />
        </TotalRow>
      </SheetBox>
      <SheetButtons>
        {refused ? <RefusedNote reason={refused} during="payment" onCards={onCards} /> : null}
        <BusyButton
          label={copy.closing.pay(total)}
          busy={paying}
          busyLabel={copy.closing.paying}
          onPress={onPay}
          testID="tab-pay"
        />
        <QuietButton label={copy.back} onPress={onBack} />
      </SheetButtons>
    </SheetStack>
  );
}

export function TabClosed({ closed, onDone }: { closed: ClosedTab; onDone: () => void }) {
  const copy = useCopy().order;
  const menu = useOrder(menuOf);
  const view = closedView(menu, closed);
  return (
    <SheetStack title={copy.closed.title} line={view.orders}>
      <SheetBox note={copy.closed.note(cardLabel(closed.tab.card))}>
        <LineRows lines={view.lines} />
        <Rule />
        <SumRows sums={view.sums} />
        <Rule />
        <TotalRow label={copy.sums.paid}>
          <ThemedText variant="sheetHeading">{view.paid}</ThemedText>
        </TotalRow>
      </SheetBox>
      <PrimaryButton label={copy.done} onPress={onDone} testID="tab-done" />
    </SheetStack>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: layout.box.gap,
  },
  group: {
    gap: layout.rowGap,
  },
  groupHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  time: {
    flex: 1,
  },
});
