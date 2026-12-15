import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { LoadFailed } from '@/components/load-failed';
import { FadeSwapView, GlideView, SideGlideView } from '@/components/motion';
import { BottomNav, useBottomNavSpace, type NavCentre } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { orderStore, useOrder } from '@/order/app-order';

import { OrderHeader } from './order-header';
import { OrderMenu } from './order-menu';
import { OrderSheets, type OrderSheet } from './order-sheets';
import { whereLabel } from './order-view';
import { TableScanner } from './table-scanner';
import { useAfterOpening, useBuilt } from './use-built';
import { YourOrder } from './your-order';

const BUILD_AFTER_MS = 500;

interface OrderScreenProps {
  centre: NavCentre;
  onBack: () => void;
  onStats?: () => void;
  onScores?: () => void;
  /** Print colour of the player who earned the coupon. */
  couponPrint: string | null;
}

/** The menu and Your order, two layers under one header and nav. */
export function OrderScreen({ centre, onBack, onStats, onScores, couponPrint }: OrderScreenProps) {
  const copy = useCopy();
  const menuIn = useOrder((state) => state.menu !== null);
  const menuFailed = useOrder((state) => state.menuFailed);
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const empty = useOrder((state) => state.cart.length === 0);
  const where = useOrder(whereLabel);
  const help = useHelpSheet();
  const [reviewing, setReviewing] = useState(false);
  const [sheet, setSheet] = useState<OrderSheet | null>(null);
  const [scanning, setScanning] = useState(false);
  const orderY = useSharedValue(0);

  if (reviewing && empty) setReviewing(false);
  // A menu that failed earlier (offline at launch) gets another go each time Order opens.
  useEffect(() => {
    if (orderStore.getState().menuFailed) void orderStore.getState().loadMenu();
  }, []);
  const opened = useAfterOpening(BUILD_AFTER_MS);
  const yourOrderBuilt = useBuilt(reviewing || opened);
  const scannerBuilt = useBuilt(scanning);

  const backToMenu = () => {
    if (!orderStore.getState().placing) setReviewing(false);
  };
  const scan = () => {
    setSheet(null);
    setScanning(true);
  };

  return (
    <Screen testID="order-screen">
      {/* Until the menu is in, only the ground shows. */}
      {menuIn ? (
        <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <SideGlideView place={reviewing ? -1 : 0} style={StyleSheet.absoluteFill}>
            <OrderMenu
              away={reviewing}
              couponPrint={couponPrint}
              onOpen={setSheet}
              onReview={() => setReviewing(true)}
            />
          </SideGlideView>
          <SideGlideView
            testID="your-order-layer"
            place={reviewing ? 0 : 1}
            style={StyleSheet.absoluteFill}
          >
            {yourOrderBuilt ? (
              <YourOrder
                scrollY={orderY}
                onCards={() => setSheet('cards')}
                onTab={() => setSheet('tab')}
                onScan={scan}
                onPlaced={() => setReviewing(false)}
              />
            ) : null}
          </SideGlideView>
        </GlideView>
      ) : menuFailed ? (
        <LoadFailed
          message={copy.connection.menuFailed}
          retryLabel={copy.error.retry}
          onRetry={() => void orderStore.getState().loadMenu()}
          style={[styles.failed, { top: headerBottom, bottom: navSpace }]}
        />
      ) : null}
      <OrderHeader
        reviewing={reviewing}
        orderY={orderY}
        whereLabel={where}
        onHelp={help.show}
        onBack={backToMenu}
        onWhere={() => setSheet('place')}
      />
      <FadeSwapView shown={!reviewing} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <BottomNav
          centre={centre}
          active="order"
          onCentre={onBack}
          onStats={onStats}
          onScores={onScores}
        />
      </FadeSwapView>
      <HelpSheet copy={copy.help.order} open={help.open} onClose={help.hide} />
      {menuIn ? <OrderSheets sheet={sheet} onSheet={setSheet} onScan={scan} /> : null}
      {scannerBuilt ? <TableScanner open={scanning} onClose={() => setScanning(false)} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  failed: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
