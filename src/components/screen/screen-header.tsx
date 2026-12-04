import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import { ThemedText } from '../themed-text';

interface ScreenHeaderProps {
  /** A round icon button, or nothing. */
  left?: ReactNode;
  title: string;
  right?: ReactNode;
}

/** The space a missing side button keeps, so the title stays centred. */
function Slot({ children }: { children?: ReactNode }) {
  const { layout } = useTheme();
  return <View style={{ width: layout.iconButtonSize }}>{children}</View>;
}

/**
 * The header row every screen has: a round button on each side and the page name between them
 * (18/22), 44 px tall, just under the status bar.
 */
export function ScreenHeader({ left, title, right }: ScreenHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.header,
        {
          top: insets.top + theme.layout.headerOffset,
          left: theme.layout.screenInset,
          right: theme.layout.screenInset,
          height: theme.layout.iconButtonSize,
        },
      ]}
    >
      <Slot>{left}</Slot>
      <ThemedText
        variant="header"
        accessibilityRole="header"
        numberOfLines={1}
        style={styles.title}
      >
        {title}
      </ThemedText>
      <Slot>{right}</Slot>
    </View>
  );
}

/** Where the header row ends, for content placed under it. */
export function useHeaderBottom(): number {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return insets.top + theme.layout.headerOffset + theme.layout.iconButtonSize;
}

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
