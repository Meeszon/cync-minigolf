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
 * PLACEHOLDER for Your group (plan step 4.3, not built yet): shows that the name went in. Back
 * goes to Your name, with the ball still claimed.
 */
export default function YourGroupPlaceholder() {
  const theme = useTheme();
  const glide = useGlideScreen();
  const status = useRound((s) => s.joinStatus);
  const me = useRound((s) => s.game?.players.find((p) => p.ball === s.claimedBall));
  const color = useRound((s) => s.round?.balls.find((b) => b.id === s.claimedBall)?.colorName);

  if (status === 'idle' || status === 'wrongCode') return <BackToJoin />;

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
          title="Your group"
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
            Your group
          </ThemedText>
          <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
            {me
              ? `You're ${me.name}, on the ${color?.toLowerCase() ?? ''} ball. This screen comes in the next step.`
              : 'This screen comes in the next step.'}
          </ThemedText>
          <View style={{ height: theme.spacing.xl }} />
          <ThemedText variant="bodySmall" color={theme.colors.textTertiary} style={styles.centre}>
            Back goes to Your name.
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
