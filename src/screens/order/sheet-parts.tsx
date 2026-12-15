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
      <View style={styles.head}>
        <SheetTitle>{title}</SheetTitle>
        {line ? <SmallLine>{line}</SmallLine> : null}
      </View>
      {children}
    </View>
  );
}

function SmallLine({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <ThemedText variant="couponLine" color={theme.colors.textSecondary} style={styles.line}>
      {children}
    </ThemedText>
  );
}

interface SheetBoxProps {
  /** Tall rows, which bring their own room. */
  rows?: boolean;
  /** A small line right under the box. */
  note?: string;
  children: ReactNode;
}

/** The dark box a sheet's list or sums sit in. */
export function SheetBox({ rows = false, note, children }: SheetBoxProps) {
  const theme = useTheme();
  const box = (
    <SheetScroll
      style={{ borderRadius: theme.radii.xl, backgroundColor: theme.colors.listBox }}
      contentStyle={rows ? styles.rows : styles.box}
    >
      {children}
    </SheetScroll>
  );
  if (!note) return box;
  return (
    <View style={styles.noted}>
      {box}
      <SmallLine>{note}</SmallLine>
    </View>
  );
}

/** The buttons at a sheet's foot, with a note about them on top. */
export function SheetButtons({ children }: { children: ReactNode }) {
  return <View style={styles.buttons}>{children}</View>;
}

export function QuietButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <TextButton label={label} onPress={onPress} height={layout.quietHeight} />;
}

const styles = StyleSheet.create({
  stack: {
    flexShrink: 1,
    gap: layout.gap,
  },
  head: {
    gap: layout.lineGap,
  },
  line: {
    textAlign: 'center',
  },
  box: {
    paddingVertical: layout.box.padY,
    paddingHorizontal: layout.box.padX,
    gap: layout.box.gap,
  },
  rows: {
    paddingVertical: layout.rowsPadY,
  },
  noted: {
    flexShrink: 1,
    gap: layout.noteGap,
  },
  buttons: {
    gap: layout.buttonGap,
  },
});
