import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { glideIn } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader } from '@/components/screen/screen-header';
import { ThemedText } from '@/components/themed-text';
import { DevLink } from '@/dev/dev-link';
import { roundStore, useRound } from '@/round/app-round';
import { useTheme } from '@/theme/theme-provider';

/**
 * PLACEHOLDER for Pick your ball (plan step 4.2, not built yet): shows that the round was joined.
 * Back leaves the round, so Join a round can be tried again.
 */
export default function PickBallPlaceholder() {
  const theme = useTheme();
  const status = useRound((s) => s.joinStatus);
  const joinCode = useRound((s) => s.joinCode);
  const balls = useRound((s) => s.round?.balls.length ?? 0);

  if (status === 'idle' || status === 'wrongCode') return <Redirect href="/" />;

  const leave = async () => {
    await roundStore.getState().leave();
    router.replace('/');
  };

  return (
    <Screen>
      <ScreenHeader
        left={<RoundIconButton icon="back" label="Leave the round" onPress={() => void leave()} />}
        title="Your ball"
        right={<RoundIconButton icon="help" label="Help" />}
      />
      <Animated.View
        entering={glideIn()}
        style={[
          styles.content,
          { paddingHorizontal: theme.layout.screenInset, gap: theme.spacing.sm },
        ]}
      >
        <ThemedText variant="caps" color={theme.colors.textTertiary}>
          Placeholder
        </ThemedText>
        <ThemedText variant="title" accessibilityRole="header" style={styles.centre}>
          Pick your ball
        </ThemedText>
        <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.centre}>
          {`Joined round ${joinCode ?? ''} with ${balls} balls. This screen comes in the next step.`}
        </ThemedText>
        <View style={{ height: theme.spacing.xl }} />
        <ThemedText variant="bodySmall" color={theme.colors.textTertiary} style={styles.centre}>
          Back leaves the round, to try Join a round again.
        </ThemedText>
      </Animated.View>
      <DevLink />
    </Screen>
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
