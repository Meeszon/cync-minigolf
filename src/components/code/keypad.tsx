import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon, type IconName } from '../icon';
import { ThemedText } from '../themed-text';

interface KeypadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  leftKey?: { icon: IconName; label: string; onPress: () => void };
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function keypadHeight({ keyHeight, keyGap }: { keyHeight: number; keyGap: number }): number {
  return (ROWS.length + 1) * keyHeight + ROWS.length * keyGap;
}

export function Keypad({ onDigit, onDelete, leftKey }: KeypadProps) {
  const copy = useCopy();
  const theme = useTheme();
  const gap = theme.layout.keyGap;

  return (
    <View accessibilityLabel={copy.common.numberPad} style={{ gap }}>
      {ROWS.map((row) => (
        <View key={row[0]} style={[styles.row, { gap }]}>
          {row.map((digit) => (
            <DigitKey key={digit} digit={digit} onPress={() => onDigit(digit)} />
          ))}
        </View>
      ))}
      <View style={[styles.row, { gap }]}>
        {leftKey ? (
          <Key label={leftKey.label} onPress={leftKey.onPress}>
            <Icon name={leftKey.icon} size={28} color={theme.colors.textSecondary} />
          </Key>
        ) : (
          <View style={styles.key} />
        )}
        <DigitKey digit="0" onPress={() => onDigit('0')} />
        <Key label={copy.common.delete} onPress={onDelete}>
          <Icon name="delete" size={26} color={theme.colors.textSecondary} />
        </Key>
      </View>
    </View>
  );
}

function DigitKey({ digit, onPress }: { digit: string; onPress: () => void }) {
  return (
    <Key label={digit} onPress={onPress} testID={`keypad-${digit}`}>
      <ThemedText variant="keyDigit">{digit}</ThemedText>
    </Key>
  );
}

function Key({
  label,
  onPress,
  testID,
  children,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      press="round"
      pressedFill={theme.colors.keyPressed}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      testID={testID}
      style={[styles.key, { height: theme.layout.keyHeight, borderRadius: theme.radii.lg }]}
    >
      {children}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  key: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
