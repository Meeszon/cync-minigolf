import { useState } from 'react';

import { useCopy } from '@/copy';
import { haptics } from '@/components/motion';
import { Sheet } from '@/components/sheet/sheet';
import { SheetSteps } from '@/components/sheet/sheet-steps';
import { useOutOfSight } from '@/components/sheet/use-out-of-sight';
import { useOrder } from '@/order/app-order';
import type { ClosedTab } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { ClosingTab, OpenTab, TabClosed } from './tab-steps';
import { FIRST_TIP } from './tab-view';
import { useKept } from './use-kept';

interface TabSheetProps {
  open: boolean;
  onClose: () => void;
  /** Another card, after a declined one. */
  onCards: () => void;
}

/** Your tab, Close tab and Tab closed. */
export function TabSheet({ open, onClose, onCards }: TabSheetProps) {
  const copy = useCopy();
  const theme = useTheme();
  const paying = useOrder((s) => s.closing);
  const { visit } = useOutOfSight(open, theme.motion.sheet.out);
  const close = () => {
    if (!paying) onClose();
  };
  return (
    <Sheet open={open} onClose={close} accessibilityLabel={copy.order.tab.title}>
      <TabSteps key={visit} open={open} paying={paying} onClose={close} onCards={onCards} />
    </Sheet>
  );
}

function TabSteps({ open, paying, onClose, onCards }: TabSheetProps & { paying: boolean }) {
  const current = useOrder((s) => s.tab);
  const tab = useKept(current, current !== null);
  const refused = useOrder((s) => s.refused);
  const closeTab = useOrder((s) => s.closeTab);
  const [closing, setClosing] = useState(false);
  const [tip, setTip] = useState<number>(FIRST_TIP);
  // The store's refusal can be about an order instead.
  const [failed, setFailed] = useState(false);
  const [closed, setClosed] = useState<ClosedTab | null>(null);
  if (failed && refused === null) setFailed(false);
  if (!tab) return null;

  const pickTip = (percent: number) => {
    if (percent === tip) return;
    haptics.tick();
    setTip(percent);
  };
  const pay = async () => {
    setFailed(false);
    const paid = await closeTab(tip);
    if (paid) {
      haptics.success();
      setClosed(paid);
    } else {
      haptics.error();
      setFailed(true);
    }
  };
  const back = () => {
    setFailed(false);
    setClosing(false);
  };

  return (
    <SheetSteps
      open={open}
      inert={paying || !open}
      step={closed ? 'closed' : closing ? 'closing' : 'open'}
      dir={closing ? 1 : -1}
    >
      {closed ? (
        <TabClosed closed={closed} onDone={onClose} />
      ) : closing ? (
        <ClosingTab
          tab={tab}
          tip={tip}
          // Paid, and about to say so.
          paying={paying || current === null}
          refused={failed ? refused : null}
          onTip={pickTip}
          onPay={() => void pay()}
          onCards={onCards}
          onBack={back}
        />
      ) : (
        <OpenTab tab={tab} onCloseTab={() => setClosing(true)} onKeep={onClose} />
      )}
    </SheetSteps>
  );
}
