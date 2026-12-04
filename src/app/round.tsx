import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { GlideProvider, GlideView, useGlideScreen } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { DevLink } from '@/dev/dev-link';
import { useRound } from '@/round/app-round';
import { BackToJoin } from '@/screens/back-to-join';
import { useTheme } from '@/theme/theme-provider';

/**
 * PLACEHOLDER for the round (plan steps 4.4 and 4.5, not built yet): Round not started until the
 * first sensor event, then In round. Back goes to Your group.
 */
export default function RoundPlaceholder() {
  const theme = useTheme();
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const started = useRound((s) => s.game?.status !== 'notStarted');
  const players = useRound((s) => s.game?.players.length ?? 0);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;

  const title = started ? 'In round' : 'Round not started';

  return (
    <GlideProvider value={glide}>
      <Screen>
        <ScreenHeader
          left={
            <RoundIconButton
              icon="back"
              label="Back"
              onPress={() => glide.go(-1, () => router.back())}
            />
          }
          title="Hole 1"
          right={<RoundIconButton icon="help" label="Help" />}
        />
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
            {title}
          </ThemedText>
          <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
            {`${players} players in this round. This screen comes in a later step.`}
          </ThemedText>
          <View style={{ height: theme.spacing.xl }} />
          <ThemedText variant="bodySmall" color={theme.colors.textTertiary} style={styles.centre}>
            Back goes to Your group.
          </ThemedText>
        </GlideView>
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
});
