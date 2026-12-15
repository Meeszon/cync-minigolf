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
  freeItem: MenuItemId | null;
}

/**
 * The round's coupon under the title, in the menu cards' two lines. Not a button: adding a drink
 * uses it.
 */
export function CouponTicket({ shown, motion, print, freeItem }: CouponTicketProps) {
  const width = useTicketWidth();
  const menu = useOrder(menuOf);
  const held = useKept(shown ? (freeItem ?? 'unused') : null, shown);
  if (held === null) return null;

  const used = held === 'unused' ? null : held;
  const view = ticketView(used && itemOf(menu, used).name);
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
          print={print}
          name={view.title}
          line={view.line}
          used={used !== null}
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
