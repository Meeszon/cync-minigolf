import { router } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/buttons/primary-button';
import { GlideProvider, GlideView, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { DevLink } from '@/dev/dev-link';
import { roundStore, useRound } from '@/round/app-round';
import { useTheme } from '@/theme/theme-provider';

/**
 * PLACEHOLDER for Results (plan step 4.10): podium → against par → leaderboard, then Return
 * balls. For now it says the round is over and goes back to Join a round (it leaves the round).
 */
export default function ResultsPlaceholder() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const glide = useGlideScreen();
  const players = useRound((s) => s.game?.players.length ?? 0);

  const leaving = useRef(false);
  const onDone = useCallback(
    () =>
      glide.go(-1, () => {
        leaving.current = true;
        router.dismissTo('/');
      }),
    [glide],
  );
  // The round is left once this screen has gone, so it does not first turn into an empty screen.
  useEffect(
    () => () => {
      if (leaving.current) void roundStore.getState().leave();
    },
    [],
  );

  return (
    <GlideProvider value={glide}>
      <Screen>
        <ScreenHeader title="Results" />
        <GlideView
          style={[
            styles.content,
            { paddingHorizontal: theme.layout.screenInset, gap: theme.spacing.sm },
          ]}
        >
          <ThemedText variant="caps" color={theme.colors.textTertiary}>
            Placeholder
          </ThemedText>
          <ThemedText variant="title" accessibilityRole="header" style={styles.centre}>
            Round over
          </ThemedText>
          <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
            {`${players} players finished. Results (podium, against par, leaderboard) come in plan step 4.10.`}
          </ThemedText>
        </GlideView>
        <View
          style={[
            styles.button,
            {
              left: theme.layout.screenInset,
              right: theme.layout.screenInset,
              bottom: insets.bottom + theme.layout.buttonBottom,
            },
          ]}
        >
          <PrimaryButton label="Back to Join a round" onPress={onDone} />
        </View>
        <DevLink />
      </Screen>
    </GlideProvider>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  button: {
    position: 'absolute',
  },
});
