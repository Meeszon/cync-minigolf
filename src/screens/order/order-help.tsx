import { useEffect, useState } from 'react';

import { useCopy } from '@/copy';
import { HelpSheet, type useHelpSheet } from '@/components/sheet/help-sheet';
import { orderStore, useOrder } from '@/order/app-order';
import { motion } from '@/theme/motion';

import { useLayerShown } from './layer-shown';

const { ticket, help: pause } = motion.orderMenu;
const LANDED_AFTER_MS = ticket.delay + ticket.land + pause;

interface OrderHelpProps {
  help: ReturnType<typeof useHelpSheet>;
  menuUp: boolean;
}

export function OrderHelp({ help, menuUp }: OrderHelpProps) {
  const copy = useCopy();
  const { open, show, hide } = help;
  const shown = useLayerShown();
  const restored = useRestored();
  const seen = useOrder((state) => state.helpSeen);
  const coupons = useOrder((state) => state.coupons.length);
  const due = shown && menuUp && restored && !seen && !open;

  useEffect(() => {
    if (!due) return;
    const timer = setTimeout(show, LANDED_AFTER_MS);
    return () => clearTimeout(timer);
  }, [coupons, due, show]);
  useEffect(() => {
    if (open) orderStore.getState().seeHelp();
  }, [open]);
  useEffect(() => {
    if (!shown) hide();
  }, [hide, shown]);

  return <HelpSheet copy={copy.help.order} open={open} onClose={hide} />;
}

function useRestored() {
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    let current = true;
    void orderStore.ready.then(() => current && setRestored(true));
    return () => {
      current = false;
    };
  }, []);
  return restored;
}
