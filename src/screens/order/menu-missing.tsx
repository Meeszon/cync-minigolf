import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { LoadFailed } from '@/components/load-failed';
import { useBottomNavSpace } from '@/components/nav/bottom-nav';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { orderStore, useOrder } from '@/order/app-order';
import { useTheme } from '@/theme/theme-provider';

import { menuLayout } from './order-menu-layout';
import { OrderStatus } from './order-status';
import type { StatusTile } from './order-view';
import { useStatus } from './use-status';

interface MenuMissingProps {
  covered: boolean;
  onOpen: (sheet: StatusTile['opens']) => void;
}

export function MenuMissing({ covered, onOpen }: MenuMissingProps) {
  const copy = useCopy();
  const { layout } = useTheme();
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const status = useStatus(covered);
  const failed = useOrder((s) => s.menuFailed);
  const empty = useOrder((s) => s.menu?.length === 0);
  const hasStatus = useOrder((s) => s.tab !== null || s.paid !== null);
  const statusTop = headerBottom + menuLayout.belowHeader;
  const side = { left: layout.screenInset, right: layout.screenInset };
  return (
    <>
      {hasStatus ? (
        <View style={[styles.part, side, { top: statusTop }]}>
          <OrderStatus view={status} onOpen={onOpen} />
        </View>
      ) : null}
      {failed || empty ? (
        <LoadFailed
          message={failed ? copy.connection.menuFailed : copy.order.menu.empty}
          retryLabel={copy.error.retry}
          onRetry={() => void orderStore.getState().loadMenu()}
          style={[
            styles.part,
            styles.wide,
            {
              top: hasStatus ? statusTop + menuLayout.status.height : headerBottom,
              bottom: navSpace,
            },
          ]}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  part: {
    position: 'absolute',
  },
  wide: {
    left: 0,
    right: 0,
  },
});
