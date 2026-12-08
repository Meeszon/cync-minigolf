import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextButton } from '@/components/buttons/text-button';
import { SheetTitle } from '@/components/sheet/sheet';
import { SheetScroll } from '@/components/sheet/sheet-scroll';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

import { orderSheetLayout as layout } from './order-sheets-layout';

interface SheetStackProps {
  title: string;
  line?: string;
  children: ReactNode;
}

/** A sheet's parts under its caps title; a `SheetBox` among them gives way when it gets long. */
export function SheetStack({ title, line, children }: SheetStackProps) {
  return (
    <View style={styles.stack}>
      <View>
        <SheetTitle>{title}</SheetTitle>
        {line ? <SmallLine top={layout.lineGap}>{line}</SmallLine> : null}
      </View>
      {children}
    </View>
  );
}

/** A small line right under a box. */
export function SheetNote({ children }: { children: string }) {
  return <SmallLine top={layout.noteGap}>{children}</SmallLine>;
}

function SmallLine({ top, children }: { top: number; children: string }) {
  const theme = useTheme();
  return (
    <ThemedText
      variant="couponLine"
      color={theme.colors.textSecondary}
      style={[styles.line, { marginTop: top }]}
    >
      {children}
    </ThemedText>
  );
}

/** The dark box a sheet's list or sums sit in. */
export function SheetBox({ rows = false, children }: { rows?: boolean; children: ReactNode }) {
  const theme = useTheme();
  return (
    <SheetScroll
      style={{ borderRadius: theme.radii.xl, backgroundColor: theme.colors.listBox }}
      contentStyle={rows ? styles.rows : styles.box}
    >
      {children}
    </SheetScroll>
  );
}

interface QuietButtonProps {
  label: string;
  onPress: () => void;
  /** Closer, right under the main button. */
  under?: boolean;
}

export function QuietButton({ label, onPress, under = false }: QuietButtonProps) {
  return (
    <TextButton
      label={label}
      onPress={onPress}
      height={layout.quietHeight}
      style={under && styles.under}
    />
  );
}

const styles = StyleSheet.create({
  stack: {
    flexShrink: 1,
    gap: layout.gap,
  },
  line: {
    textAlign: 'center',
  },
  box: {
    paddingVertical: layout.boxPadY,
    paddingHorizontal: layout.boxPadX,
    gap: layout.boxGap,
  },
  rows: {
    paddingVertical: layout.rowsPadY,
  },
  under: {
    marginTop: layout.quietGap,
  },
});
