import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { useCopy } from '@/copy';
import { LoadFailed } from '@/components/load-failed';
import { EdgeBack, FadeSwapView, GlideView, SideGlideView } from '@/components/motion';
import { BottomNav, useBottomNavSpace, type NavCentre } from '@/components/nav/bottom-nav';
import { NavSwipe } from '@/components/nav/nav-swipe';
import { Screen } from '@/components/screen/screen';
import { useHeaderBottom } from '@/components/screen/screen-header';
import { useHelpSheet } from '@/components/sheet/help-sheet';
import { orderStore, useOrder } from '@/order/app-order';
import { menuOf } from '@/order/menu';

import { OrderHeader } from './order-header';
import { OrderHelp } from './order-help';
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
}

export function OrderScreen({ centre, onBack, onStats, onScores }: OrderScreenProps) {
  const copy = useCopy();
  const menuIn = useOrder((state) => menuOf(state).length > 0);
  const menuEmpty = useOrder((state) => state.menu?.length === 0);
  const menuFailed = useOrder((state) => state.menuFailed);
  const headerBottom = useHeaderBottom();
  const navSpace = useBottomNavSpace();
  const empty = useOrder((state) => state.cart.length === 0);
  const where = useOrder(whereLabel);
  const placing = useOrder((state) => state.placing);
  const help = useHelpSheet();
  const [reviewing, setReviewing] = useState(false);
  const [sheet, setSheet] = useState<OrderSheet | null>(null);
  const [scanning, setScanning] = useState(false);

  if (reviewing && empty) setReviewing(false);
  useEffect(() => {
    if (orderStore.getState().menuFailed) void orderStore.getState().loadMenu();
  }, []);
  const opened = useAfterOpening(BUILD_AFTER_MS);
  const yourOrderBuilt = useBuilt(reviewing || opened);
  const scannerBuilt = useBuilt(scanning);

  const overlaid = sheet !== null || scanning || help.open;

  const backToMenu = () => {
    if (!orderStore.getState().placing) setReviewing(false);
  };
  const scan = () => {
    setSheet(null);
    setScanning(true);
  };

  return (
    <Screen testID="order-screen">
      {menuIn ? (
        <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <NavSwipe active="order" onCentre={onBack} shown={!reviewing} enabled={!overlaid}>
            <SideGlideView place={reviewing ? -1 : 0} style={StyleSheet.absoluteFill}>
              <OrderMenu
                away={reviewing}
                covered={sheet !== null}
                onOpen={setSheet}
                onReview={() => setReviewing(true)}
              />
            </SideGlideView>
          </NavSwipe>
          <EdgeBack
            onBack={backToMenu}
            shown={reviewing}
            enabled={!overlaid && !placing}
            top={headerBottom}
          >
            <SideGlideView
              testID="your-order-layer"
              place={reviewing ? 0 : 1}
              style={StyleSheet.absoluteFill}
            >
              {yourOrderBuilt ? (
                <YourOrder
                  onCards={() => setSheet('cards')}
                  onTab={() => setSheet('tab')}
                  onScan={scan}
                  onWhere={() => setSheet('place')}
                  onPlaced={() => setReviewing(false)}
                />
              ) : null}
            </SideGlideView>
          </EdgeBack>
        </GlideView>
      ) : menuFailed || menuEmpty ? (
        <LoadFailed
          message={menuFailed ? copy.connection.menuFailed : copy.order.menu.empty}
          retryLabel={copy.error.retry}
          onRetry={() => void orderStore.getState().loadMenu()}
          style={[styles.failed, { top: headerBottom, bottom: navSpace }]}
        />
      ) : null}
      <OrderHeader
        reviewing={reviewing}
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
      <OrderHelp help={help} menuUp={menuIn && !reviewing && !scanning && sheet === null} />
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
