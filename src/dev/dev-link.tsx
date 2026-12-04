// DEV TOOL: a small way into the dev panel from the app's screens. Renders nothing in production.

import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useHeaderBottom } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/theme/theme-provider';

/** "Dev" in the gap under the header, on the right. */
export function DevLink() {
  const theme = useTheme();
  const headerBottom = useHeaderBottom();
  if (!__DEV__) return null;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Dev panel"
      hitSlop={12}
      onPress={() => router.push('/dev/panel')}
      style={[
        styles.link,
        { top: headerBottom + theme.spacing.md, right: theme.layout.screenInset },
      ]}
    >
      <ThemedText variant="caps" color={theme.colors.textTertiary}>
        Dev
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    position: 'absolute',
    zIndex: 10,
  },
});
