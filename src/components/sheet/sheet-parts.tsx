import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { TextButton } from '../buttons/text-button';
import { ThemedText } from '../themed-text';
import { SheetTitle } from './sheet';
import { sheetPartsLayout as layout } from './sheet-layout';
import { SheetScroll } from './sheet-scroll';

interface SheetStackProps {
  title: string;
  line?: string;
  children: ReactNode;
}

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
  rows?: boolean;
  note?: string;
  total?: ReactNode;
  fromEnd?: boolean;
  children: ReactNode;
}

export function SheetBox({ rows = false, note, total, fromEnd, children }: SheetBoxProps) {
  const theme = useTheme();
  const box = (
    <View
      style={[
        styles.frame,
        { borderRadius: theme.radii.xl, backgroundColor: theme.colors.listBox },
      ]}
    >
      <SheetScroll
        fromEnd={fromEnd}
        contentStyle={rows ? styles.rows : [styles.box, total != null && styles.overTotal]}
      >
        {children}
      </SheetScroll>
      {total != null ? <View style={[styles.box, styles.total]}>{total}</View> : null}
    </View>
  );
  if (!note) return box;
  return (
    <View style={styles.noted}>
      {box}
      <SmallLine>{note}</SmallLine>
    </View>
  );
}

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
  frame: {
    flexShrink: 1,
    overflow: 'hidden',
  },
  box: {
    paddingVertical: layout.box.padY,
    paddingHorizontal: layout.box.padX,
    gap: layout.box.gap,
  },
  overTotal: {
    paddingBottom: 0,
  },
  total: {
    paddingTop: layout.box.gap,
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
