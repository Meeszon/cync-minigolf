import { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import type Animated from 'react-native-reanimated';
import { useSharedValue } from 'react-native-reanimated';

import { FadeSwapView, GlideView, SideGlideView } from '@/components/motion';
import { BottomNav, type NavCentre } from '@/components/nav/bottom-nav';
import { Screen } from '@/components/screen/screen';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { orderStore, useOrder } from '@/order/app-order';

import { HELP_COPY } from '../help-copy';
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
  const empty = useOrder((state) => state.cart.length === 0);
  const where = useOrder(whereLabel);
  const help = useHelpSheet();
  const [reviewing, setReviewing] = useState(false);
  const [sheet, setSheet] = useState<OrderSheet | null>(null);
  const [scanning, setScanning] = useState(false);
  const menu = useRef<Animated.ScrollView>(null);
  const menuY = useSharedValue(0);
  const orderY = useSharedValue(0);

  if (reviewing && empty) setReviewing(false);
  const opened = useAfterOpening(BUILD_AFTER_MS);
  const yourOrderBuilt = useBuilt(reviewing || opened);
  const scannerBuilt = useBuilt(scanning);

  const backToMenu = () => {
    if (!orderStore.getState().placing) setReviewing(false);
  };
  const placed = () => {
    menu.current?.scrollTo({ y: 0, animated: false });
    menuY.set(0);
    setReviewing(false);
  };
  const scan = () => {
    setSheet(null);
    setScanning(true);
  };

  return (
    <Screen testID="order-screen">
      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <SideGlideView place={reviewing ? -1 : 0} style={StyleSheet.absoluteFill}>
          <OrderMenu
            scrollRef={menu}
            scrollY={menuY}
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
              onPlaced={placed}
            />
          ) : null}
        </SideGlideView>
      </GlideView>
      <OrderHeader
        reviewing={reviewing}
        menuY={menuY}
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
      <HelpSheet copy={HELP_COPY.order} open={help.open} onClose={help.hide} />
      <OrderSheets sheet={sheet} onSheet={setSheet} onScan={scan} />
      {scannerBuilt ? <TableScanner open={scanning} onClose={() => setScanning(false)} /> : null}
    </Screen>
  );
}
