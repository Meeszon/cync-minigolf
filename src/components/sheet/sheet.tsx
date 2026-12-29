import { useMemo, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions, type HostInstance } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue } from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { cssGradient } from '@/theme/css-gradient';
import { ThemedText } from '../themed-text';
import { SheetDragProvider } from './sheet-drag-context';
import { sheetLayout } from './sheet-layout';
import { useBrowserDrag } from './use-browser-drag';
import { useSheetMotion } from './use-sheet-motion';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  accessibilityLabel: string;
  lift?: SharedValue<number>;
  children: ReactNode;
}

export function Sheet({ open, onClose, accessibilityLabel, lift, children }: SheetProps) {
  const copy = useCopy();
  const theme = useTheme();
  const { height: screenHeight } = useWindowDimensions();
  const card = useRef<HostInstance>(null);
  const motion = useSheetMotion({ open, onClose, lift, screenHeight });
  const { pan, heldByList, dragged, cardStyle, scrimStyle, onLayout } = motion;
  const drag = useMemo(() => ({ pan, heldByList }), [heldByList, pan]);
  useBrowserDrag(card, { heldByList, dragged });

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.overHeader]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.scrim }, scrimStyle]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={copy.common.close}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      </Animated.View>
      <GestureDetector gesture={pan}>
        <Animated.View
          ref={card}
          accessibilityViewIsModal={open}
          accessibilityLabel={accessibilityLabel}
          onLayout={onLayout}
          style={[
            styles.card,
            {
              left: sheetLayout.inset,
              right: sheetLayout.inset,
              bottom: sheetLayout.inset,
              maxHeight: screenHeight - sheetLayout.screenLeft,
              borderRadius: sheetLayout.radius,
              paddingTop: sheetLayout.padTop,
              paddingHorizontal: sheetLayout.padX,
              paddingBottom: sheetLayout.padBottom,
              backgroundImage: cssGradient(theme.gradients.sheet),
              boxShadow: `inset 0 1px 0 ${theme.colors.sheetEdge}, ${sheetLayout.shadow}`,
            },
            cardStyle,
          ]}
        >
          <SheetDragProvider value={drag}>{children}</SheetDragProvider>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

export function SheetTitle({
  children,
  size = 'small',
}: {
  children: string;
  size?: 'small' | 'large';
}) {
  const large = size === 'large';
  return (
    <ThemedText
      variant={large ? 'sheetHeading' : 'sheetTitle'}
      accessibilityRole="header"
      style={[styles.title, large && { maxWidth: sheetLayout.headingMaxWidth }]}
    >
      {children}
    </ThemedText>
  );
}

export function SheetLine({ children }: { children: string }) {
  const theme = useTheme();
  return (
    <ThemedText
      variant="body"
      color={theme.colors.textSecondary}
      noLoneWord
      style={[styles.title, { maxWidth: sheetLayout.lineMaxWidth, marginTop: sheetLayout.lineGap }]}
    >
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  // Above the header, which sits over the screen's content.
  overHeader: {
    zIndex: 4,
  },
  card: {
    position: 'absolute',
  },
  title: {
    textAlign: 'center',
    alignSelf: 'center',
  },
});
