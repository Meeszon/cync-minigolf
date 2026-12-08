import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';
import Animated from 'react-native-reanimated';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { haptics, useShake } from '@/components/motion';
import { ThemedText } from '@/components/themed-text';
import { formatCardNumber, formatExpiry, isCompleteCard } from '@/order/card';
import type { CardEntry } from '@/order/types';
import { useTheme } from '@/theme/theme-provider';

import { CardField } from './card-field';
import { orderSheetLayout as layout } from './order-sheets-layout';
import { QuietButton, SheetStack } from './sheet-parts';

type Input = ComponentRef<typeof TextInput>;

const EMPTY: CardEntry = { number: '', expires: '', cvc: '', zip: '' };
const FULL: Record<keyof CardEntry, number> = { number: 19, expires: 5, cvc: 3, zip: 5 };
const digits = (text: string, most: number) => text.replace(/\D/g, '').slice(0, most);

type Field = RefObject<Input | null>;

interface CardFormProps {
  /** False when the card could not be added. */
  onAdd: (entry: CardEntry) => boolean;
  onBack: () => void;
}

/** What is typed lives only here, and is gone with the form. */
export function CardForm({ onAdd, onBack }: CardFormProps) {
  const theme = useTheme();
  const [entry, setEntry] = useState(EMPTY);
  const [shakes, setShakes] = useState(0);
  const shake = useShake(shakes);
  const number = useRef<Input>(null);
  const expires = useRef<Input>(null);
  const cvc = useRef<Input>(null);
  const zip = useRef<Input>(null);
  const complete = isCompleteCard(entry);

  // A number pad has no Next key. Autofill also fills fields you are not in: those move nothing.
  const type = (key: keyof CardEntry, value: string, field: Field, next?: Field) => {
    setEntry((now) => ({ ...now, [key]: value }));
    const justFull = value.length === FULL[key] && entry[key].length < FULL[key];
    if (justFull && field.current?.isFocused()) next?.current?.focus();
  };

  const add = () => {
    if (complete && onAdd(entry)) return;
    setShakes((n) => n + 1);
    haptics.error();
  };

  return (
    <SheetStack title="Add a card">
      <Animated.View style={[styles.fields, shake]}>
        <CardField
          ref={number}
          autoFocus
          value={entry.number}
          onChangeText={(text) => type('number', formatCardNumber(text), number, expires)}
          placeholder="Card number"
          accessibilityLabel="Card number"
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
              placeholder="MM/YY"
              accessibilityLabel="Expiry, month and year"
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
              placeholder="CVC"
              accessibilityLabel="Security code"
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
          placeholder="ZIP code"
          accessibilityLabel="ZIP code"
          textContentType="postalCode"
          autoComplete="postal-code"
          testID="card-zip"
        />
        <ThemedText variant="couponLine" color={theme.colors.textSecondary} style={styles.saved}>
          Saved on this phone for your next order.
        </ThemedText>
      </Animated.View>
      <View style={styles.buttons}>
        <PrimaryButton
          label="Add card"
          dimmed={!complete}
          accessibilityHint={complete ? undefined : 'Fill in all four fields first'}
          onPress={add}
          testID="card-add"
        />
        <QuietButton label="Back" onPress={onBack} />
      </View>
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
    marginTop: 2,
    marginHorizontal: 6,
  },
  buttons: {
    marginTop: -4,
    gap: layout.fieldGap,
  },
});
