import { useEffect, useRef, useState } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { bezier, evenWhenReduced } from '@/components/motion';
import { couponLanding } from '@/navigation/coupon-landing';
import { motion } from '@/theme/motion';

import { ticketLayout } from './order-menu-layout';

export const TICKET_ROOM = ticketLayout.above + ticketLayout.height;

export type TicketMotion = ReturnType<typeof useTicketMotion>;

/** The room under the title opens and closes; the ticket lands in it. `away`: nobody sees it. */
export function useTicketMotion(shown: boolean, away: boolean) {
  const reduceMotion = useReducedMotion();
  const [there] = useState(() => shown && couponLanding.done());
  const room = useSharedValue(shown ? 1 : 0);
  const land = useSharedValue(there ? 1 : 0);
  const wasAway = useRef(away);

  useEffect(() => {
    const { ticket } = motion.orderMenu;
    const easing = bezier(motion.easing.out);
    const to = shown ? 1 : 0;
    const jump = reduceMotion || wasAway.current;
    room.set(jump ? to : withTiming(to, { ...evenWhenReduced, duration: ticket.room, easing }));
    if (!shown) {
      const duration = motion.reducedFade;
      land.set(wasAway.current ? 0 : withTiming(0, { ...evenWhenReduced, duration, easing }));
      return;
    }
    if (couponLanding.done()) {
      land.set(1);
      return;
    }
    couponLanding.finish();
    const duration = reduceMotion ? motion.reducedFade : ticket.land;
    land.set(withDelay(ticket.delay, withTiming(1, { ...evenWhenReduced, duration, easing })));
  }, [land, reduceMotion, room, shown]);

  // After the effect above, which needs what was on screen before this change.
  useEffect(() => {
    wasAway.current = away;
  }, [away]);

  const { from, scale } = motion.orderMenu.ticket;
  return {
    /** How far the room is open, 0 to 1. */
    open: room,
    room: useAnimatedStyle(() => ({ height: TICKET_ROOM * room.get() })),
    ticket: useAnimatedStyle(() => {
      const left = reduceMotion ? 0 : 1 - land.get();
      return {
        opacity: land.get(),
        transform: [{ translateY: from * left }, { scale: 1 - (1 - scale) * left }],
      };
    }),
  };
}
