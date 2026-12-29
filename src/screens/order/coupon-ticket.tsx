import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { TicketFace, useTicketWidth } from '@/components/ticket/ticket-face';
import { useOrder } from '@/order/app-order';
import { ticketView } from '@/order/coupon-view';
import { itemOf, menuOf } from '@/order/menu';
import type { MenuItemId } from '@/order/types';

import { ticketLayout } from './order-menu-layout';
import { useKept } from './use-kept';
import type { TicketMotion } from './use-ticket-motion';

interface CouponTicketProps {
  shown: boolean;
  motion: TicketMotion;
  print: string;
  coupons: number;
  freeItems: readonly MenuItemId[];
}

export function CouponTicket({ shown, motion, print, coupons, freeItems }: CouponTicketProps) {
  const width = useTicketWidth();
  const menu = useOrder(menuOf);
  const fresh = useMemo(
    () => ({
      ...ticketView(
        coupons,
        freeItems.map((item) => itemOf(menu, item).name),
      ),
      print,
    }),
    [coupons, freeItems, menu, print],
  );
  const view = useKept(shown ? fresh : null, shown);
  if (view === null) return null;

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={motion.room}
    >
      <Animated.View
        testID="coupon-ticket"
        accessible
        accessibilityRole="image"
        accessibilityLabel={view.label}
        style={[styles.ticket, { width }, motion.ticket]}
      >
        <TicketFace
          size={ticketLayout}
          width={width}
          print={view.print}
          name={view.title}
          line={view.line}
          used={view.used}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ticket: {
    marginTop: ticketLayout.above,
    height: ticketLayout.height,
  },
});
