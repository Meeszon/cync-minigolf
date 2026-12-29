import { useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Keyboard, StyleSheet, View, type TextInput } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { focusInPlace } from '@/components/focus-in-place';
import { haptics, useShake } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { formatCardNumber, formatExpiry, isCompleteCard, isOnlyExpiryWrong } from '@/order/card';
import { useCardFill } from '@/order/card-fill';
import type { CardAdded, CardEntry, CardRejection } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { BusyButton } from './busy-button';
import { CardField } from './card-field';
import { orderSheetLayout as layout } from './order-sheets-layout';
import { RefusedNote } from './refused-note';
import { QuietButton, SheetButtons, SheetStack } from '@/components/sheet/sheet-parts';

type Input = ComponentRef<typeof TextInput>;

const EMPTY: CardEntry = { number: '', expires: '', cvc: '', zip: '' };
const FULL: Record<keyof CardEntry, number> = { number: 19, expires: 5, cvc: 3, zip: 5 };
const digits = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most);

type Field = RefObject<Input | null>;

interface CardFormProps {
  open: boolean;
  busy: boolean;
  onAdd: (entry: CardEntry) => Promise<CardAdded>;
  onFilled: () => void;
  onBack: () => void;
}

export function CardForm({ open, busy, onAdd, onFilled, onBack }: CardFormProps) {
  const copy = useCopy().order;
  const words = copy.cardForm;
  const theme = useTheme();
  const [entry, setEntry] = useState(EMPTY);
  const [shakes, setShakes] = useState(0);
  const shake = useShake(shakes);
  const number = useRef<Input>(null);
  const expires = useRef<Input>(null);
  const cvc = useRef<Input>(null);
  const zip = useRef<Input>(null);
  const [refused, setRefused] = useState<CardRejection | null>(null);
  const complete = isCompleteCard(entry);
  const missing = isOnlyExpiryWrong(entry) ? words.wrongExpiry : words.incomplete;
  const hint = complete ? undefined : missing;
  const adding = useRef(false);

  // Not autoFocus: the form is rebuilt while the sheet is closed.
  useEffect(() => {
    if (open && !useCardFill.getState().prefilled) focusInPlace(number.current);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    useCardFill.setState({ formOpen: true });
    const stop = useCardFill.subscribe(({ entry: filled }) => {
      if (!filled) return;
      setEntry(filled);
      setRefused(null);
      useCardFill.setState({ entry: null });
    });
    return () => {
      stop();
      useCardFill.setState({ formOpen: false, entry: null });
    };
  }, [open]);

  // A number pad has no Next key. Autofill also fills fields you are not in: those move nothing.
  const type = (key: keyof CardEntry, value: string, field: Field, next?: Field) => {
    setEntry((now) => ({ ...now, [key]: value }));
    setRefused(null);
    const justFull = value.length === FULL[key] && entry[key].length < FULL[key];
    if (!justFull || !field.current?.isFocused()) return;
    if (next) focusInPlace(next.current);
    else onFilled();
  };

  const add = async () => {
    if (adding.current) return;
    if (complete) {
      adding.current = true;
      setRefused(null);
      const added = await onAdd(entry);
      adding.current = false;
      if (added.ok) return;
      setRefused(added.reason);
      Keyboard.dismiss();
    }
    setShakes((n) => n + 1);
    haptics.error();
  };

  return (
    <SheetStack title={words.title}>
      <Animated.View style={[styles.fields, shake]}>
        <CardField
          ref={number}
          value={entry.number}
          onChangeText={(text) => type('number', formatCardNumber(text), number, expires)}
          placeholder={words.number}
          accessibilityLabel={words.number}
          textContentType="creditCardNumber"
          autoComplete="cc-number"
          testID="card-number"
        />
        <View style={styles.pair}>
          <View style={styles.half}>
            <CardField
              ref={expires}
              value={entry.expires}
              onChangeText={(text) => type('expires', formatExpiry(text), expires, cvc)}
              placeholder={words.expiry}
              accessibilityLabel={words.expiryLabel}
              textContentType="creditCardExpiration"
              autoComplete="cc-exp"
              testID="card-expires"
            />
          </View>
          <View style={styles.half}>
            <CardField
              ref={cvc}
              value={entry.cvc}
              onChangeText={(text) => type('cvc', digits(text, FULL.cvc), cvc, zip)}
              placeholder={words.cvc}
              accessibilityLabel={words.cvcLabel}
              textContentType="creditCardSecurityCode"
              autoComplete="cc-csc"
              testID="card-cvc"
            />
          </View>
        </View>
        <CardField
          ref={zip}
          value={entry.zip}
          onChangeText={(text) => type('zip', digits(text, FULL.zip), zip)}
          placeholder={words.zip}
          accessibilityLabel={words.zip}
          textContentType="postalCode"
          autoComplete="postal-code"
          testID="card-zip"
        />
        <ThemedText variant="couponLine" color={theme.colors.textSecondary} style={styles.saved}>
          {words.kept}
        </ThemedText>
      </Animated.View>
      <SheetButtons>
        {refused ? <RefusedNote reason={refused} during="card" /> : null}
        <BusyButton
          label={words.add}
          busy={busy}
          busyLabel={words.adding}
          dimmed={!complete}
          accessibilityHint={hint}
          onPress={() => void add()}
          testID="card-add"
        />
        <QuietButton label={copy.back} onPress={onBack} />
      </SheetButtons>
    </SheetStack>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: layout.fieldGap,
  },
  pair: {
    flexDirection: 'row',
    gap: layout.fieldGap,
  },
  half: {
    flex: 1,
  },
  saved: {
    marginHorizontal: layout.savedInset,
  },
});
