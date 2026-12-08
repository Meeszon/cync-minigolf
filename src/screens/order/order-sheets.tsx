import { useState } from 'react';

import { CardsSheet } from './cards-sheet';
import { PlaceSheet } from './place-sheet';
import { ReceiptSheet } from './receipt-sheet';
import { TabSheet } from './tab-sheet';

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
  return (
    <>
      <ReceiptSheet open={sheet === 'receipt'} onClose={close} />
      <TabSheet open={sheet === 'tab'} onClose={close} onCards={otherCard} />
      <PlaceSheet open={sheet === 'place'} onClose={close} onScan={onScan} />
      <CardsSheet open={sheet === 'cards'} onClose={closeCards} />
    </>
  );
}
