import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { PressableScale } from '../buttons/pressable-scale';
import { Icon, type IconName } from '../icon';
import { ThemedText } from '../themed-text';

interface KeypadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  /** The key left of 0, e.g. back to the camera on Join a round. */
  leftKey?: { icon: IconName; label: string; onPress: () => void };
}

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

/**
 * The number pad (Join a round): 3 × 4 keys, 64 px tall, no fill until pressed. A pressed key
 * fills faintly and shrinks to .95.
 */
export function Keypad({ onDigit, onDelete, leftKey }: KeypadProps) {
  const theme = useTheme();
  const gap = theme.layout.keyGap;

  return (
    <View accessibilityLabel="Number pad" style={{ gap }}>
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
        <Key label="Delete" onPress={onDelete}>
          <Icon name="delete" size={26} color={theme.colors.textSecondary} />
        </Key>
      </View>
    </View>
  );
}

function DigitKey({ digit, onPress }: { digit: string; onPress: () => void }) {
  return (
    <Key label={digit} onPress={onPress}>
      <ThemedText variant="keyDigit">{digit}</ThemedText>
    </Key>
  );
}

function Key({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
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
