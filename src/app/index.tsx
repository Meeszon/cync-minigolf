import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ground } from '@/components/ground';
import { ThemedText } from '@/components/themed-text';
import { VenueLogo } from '@/components/venue-logo';
import { VenueSwitch } from '@/components/venue-switch';
import { useTheme } from '@/theme/theme-provider';

/** Placeholder home: shows the venue's ground, logo and type. Replaced by Join in plan step 4. */
export default function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { venue } = theme;

  return (
    <View style={styles.screen}>
      <Ground />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + theme.spacing.xl,
            paddingBottom: insets.bottom + theme.spacing.md,
            paddingHorizontal: theme.layout.screenInset,
          },
        ]}
      >
        <View style={[styles.hero, { gap: theme.spacing.sm }]}>
          <VenueLogo width={120} />
          <ThemedText variant="caps" color={theme.colors.textSecondary} style={styles.center}>
            {venue.brand.appName}
          </ThemedText>
          <ThemedText variant="title" accessibilityRole="header" style={styles.center}>
            Ready to play?
          </ThemedText>
          <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.center}>
            Scan the QR code on your receipt to join your group. Strokes count themselves.
          </ThemedText>
        </View>
        <View style={{ gap: theme.spacing.sm }}>
          {__DEV__ ? (
            <Link href="/dev/ball" style={[theme.text.caps, styles.center, styles.devLink]}>
              Ball spike (dev)
            </Link>
          ) : null}
          <VenueSwitch />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  devLink: {
    color: '#FFFFFF',
    paddingVertical: 12,
  },
});
