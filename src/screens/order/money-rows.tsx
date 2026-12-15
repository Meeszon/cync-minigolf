import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { orderSheetLayout } from './order-sheets-layout';
import type { LineView, SumView } from './receipt-view';

/** Subtotal, tax and the like: what it is, and how much. */
export function SumRows({ sums }: { sums: readonly SumView[] }) {
  const theme = useTheme();
  return (
    <View style={styles.rows}>
      {sums.map(({ label, amount }) => (
        <View key={label} accessible style={styles.row}>
          <ThemedText variant="orderRow" color={theme.colors.textSecondary}>
            {label}
          </ThemedText>
          <ThemedText variant="orderRow" style={styles.digits}>
            {amount}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** "2× Coca-Cola $7.00". */
export function LineRows({ lines }: { lines: readonly LineView[] }) {
  return (
    <View style={styles.rows}>
      {lines.map((line) => (
        <View key={line.key} accessible style={styles.line}>
          <ThemedText variant="orderRow" style={[styles.count, styles.digits]}>
            {line.count}
          </ThemedText>
          <ThemedText variant="orderRow" numberOfLines={1} style={styles.name}>
            {line.name}
          </ThemedText>
          <ThemedText variant="orderRow" style={styles.digits}>
            {line.price}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

interface TotalRowProps {
  label: string;
  /** A running sum, not the last word. */
  light?: boolean;
  children: ReactNode;
}

export function TotalRow({ label, light = false, children }: TotalRowProps) {
  return (
    <View accessible style={[styles.row, styles.total]}>
      <ThemedText variant={light ? 'orderRow' : 'orderRowBold'}>{label}</ThemedText>
      {children}
    </View>
  );
}

export function Rule() {
  return <View style={styles.rule} />;
}

const styles = StyleSheet.create({
  rows: {
    gap: orderSheetLayout.rowGap,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  total: {
    minHeight: 30,
  },
  line: {
    flexDirection: 'row',
    gap: 12,
  },
  count: {
    width: orderSheetLayout.countWidth,
  },
  name: {
    flex: 1,
  },
  digits: {
    fontVariant: ['tabular-nums'],
  },
  rule: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
});
