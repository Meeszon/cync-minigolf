import { useState } from 'react';
import { Keyboard } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { Icon } from '@/components/icon';
import { haptics } from '@/components/motion';
import { Sheet } from '@/components/sheet/sheet';
import { SheetSteps } from '@/components/sheet/sheet-steps';
import { useOutOfSight } from '@/components/sheet/use-out-of-sight';
import { useSheetLift } from '@/components/sheet/use-sheet-lift';
import { useOrder } from '@/order/app-order';
import { cardLabel } from '@/order/card';
import type { CardEntry } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { CardForm } from './card-form';
import { CardMark } from './card-mark';
import { ChoiceRow } from '@/components/sheet/choice-row';
import { orderSheetLayout as layout } from './order-sheets-layout';
import { QuietButton, SheetBox, SheetStack } from '@/components/sheet/sheet-parts';

export function CardsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const copy = useCopy().order.cards;
  const theme = useTheme();
  const tabOpen = useOrder((s) => s.tab !== null);
  const title = tabOpen ? copy.payWith : copy.openOn;
  const { visit } = useOutOfSight(open, theme.motion.sheet.out);
  const { lift, cardHeight, isUnderKeyboard } = useSheetLift();
  const [busy, setBusy] = useState(false);
  const close = () => {
    if (busy) return;
    Keyboard.dismiss();
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} accessibilityLabel={title} lift={lift}>
      <CardSteps
        key={visit}
        title={title}
        open={open}
        busy={busy}
        onBusy={setBusy}
        onClose={close}
        cardHeight={cardHeight}
        onFilled={() => {
          if (isUnderKeyboard()) Keyboard.dismiss();
        }}
      />
    </Sheet>
  );
}

interface CardStepsProps {
  title: string;
  open: boolean;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onClose: () => void;
  cardHeight: SharedValue<number>;
  onFilled: () => void;
}

function CardSteps(props: CardStepsProps) {
  const { title, open, busy, onBusy, onClose, cardHeight, onFilled } = props;
  const copy = useCopy();
  const theme = useTheme();
  const cards = useOrder((s) => s.cards);
  const cardId = useOrder((s) => s.cardId);
  const pickCard = useOrder((s) => s.pickCard);
  const addCard = useOrder((s) => s.addCard);
  const [adding, setAdding] = useState(cards.length === 0);

  const pick = (id: string) => {
    pickCard(id);
    onClose();
  };
  const add = async (entry: CardEntry) => {
    onBusy(true);
    const added = await addCard(entry);
    onBusy(false);
    if (added.ok) {
      haptics.tap();
      onClose();
    }
    return added;
  };

  const back = () => {
    if (cards.length === 0) {
      onClose();
      return;
    }
    Keyboard.dismiss();
    setAdding(false);
  };

  return (
    <SheetSteps
      open={open}
      inert={busy || !open}
      step={adding ? 'add' : 'cards'}
      dir={adding ? 1 : -1}
      cardHeight={cardHeight}
    >
      {adding ? (
        <CardForm open={open} busy={busy} onAdd={add} onFilled={onFilled} onBack={back} />
      ) : (
        <SheetStack title={title}>
          <SheetBox rows>
            {cards.map((card) => (
              <ChoiceRow
                key={card.id}
                mark={<CardMark brand={card.brand} />}
                title={cardLabel(card)}
                line={copy.order.cards.expires(card.expires)}
                height={layout.choiceHeight}
                selected={card.id === cardId}
                onPress={() => pick(card.id)}
              />
            ))}
            <ChoiceRow
              mark={<Icon name="plus" size={16} color={theme.colors.text} />}
              title={copy.order.cards.add}
              height={layout.choiceHeight}
              dashed
              onPress={() => setAdding(true)}
              testID="cards-add"
            />
          </SheetBox>
          <QuietButton label={copy.common.cancel} onPress={onClose} />
        </SheetStack>
      )}
    </SheetSteps>
  );
}
