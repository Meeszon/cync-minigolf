import { useState } from 'react';

import { CardsSheet } from './cards-sheet';
import { PlaceSheet } from './place-sheet';
import { ReceiptSheet } from './receipt-sheet';
import { TabSheet } from './tab-sheet';
import { useBuilt } from './use-built';

export type OrderSheet = 'cards' | 'receipt' | 'tab' | 'place';

interface OrderSheetsProps {
  sheet: OrderSheet | null;
  onSheet: (sheet: OrderSheet | null) => void;
  onScan: () => void;
}

export function OrderSheets({ sheet, onSheet, onScan }: OrderSheetsProps) {
  const [cardsForTab, setCardsForTab] = useState(false);
  const close = () => onSheet(null);
  const closeCards = () => {
    setCardsForTab(false);
    onSheet(cardsForTab ? 'tab' : null);
  };
  const otherCard = () => {
    setCardsForTab(true);
    onSheet('cards');
  };
  // Each is built the first time it opens, so opening Order builds none of them.
  const receipt = useBuilt(sheet === 'receipt');
  const tab = useBuilt(sheet === 'tab');
  const place = useBuilt(sheet === 'place');
  const cards = useBuilt(sheet === 'cards');
  return (
    <>
      {receipt ? <ReceiptSheet open={sheet === 'receipt'} onClose={close} /> : null}
      {tab ? <TabSheet open={sheet === 'tab'} onClose={close} onCards={otherCard} /> : null}
      {place ? <PlaceSheet open={sheet === 'place'} onClose={close} onScan={onScan} /> : null}
      {cards ? <CardsSheet open={sheet === 'cards'} onClose={closeCards} /> : null}
    </>
  );
}
