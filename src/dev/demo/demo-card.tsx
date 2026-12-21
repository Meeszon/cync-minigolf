import { useEffect } from 'react';

import { fillCard, useCardFill } from '@/order/card-fill';
import type { CardEntry } from '@/order/types';

export const TEST_CARD: CardEntry = {
  number: '4242 4242 4242 4242',
  expires: '12/30',
  cvc: '123',
  zip: '10001',
};

// An effect, not a store listener: the card form listens for fills only after it sets formOpen.
export function DemoCard() {
  const formOpen = useCardFill((s) => s.formOpen);
  useEffect(() => {
    useCardFill.setState({ prefilled: true });
    return () => useCardFill.setState({ prefilled: false });
  }, []);
  useEffect(() => {
    if (formOpen) fillCard(TEST_CARD);
  }, [formOpen]);
  return null;
}
