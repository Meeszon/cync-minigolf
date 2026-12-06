// DEV TOOL: the dev panel (plan step 3). Drives the simulated round and shows the game state.
// Left out of production builds: its route renders it only when __DEV__.

import { Link, router } from 'expo-router';
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ground } from '@/components/ground';
import { ThemedText } from '@/components/themed-text';
import { VenueSwitch } from '@/components/venue-switch';
import { roundStore, simulator, useRound } from '@/round/app-round';
import { AUTOPLAY_SPEEDS } from '@/round/simulator';
import { useTheme } from '@/theme/theme-provider';

import { DevButton } from './dev-button';
import { RoundReadout } from './round-readout';

const BALL_COUNTS = [2, 3, 4, 5, 6];

export function DevPanel() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sim = useSyncExternalStore(simulator.subscribeStatus, simulator.getStatus);
  const joinStatus = useRound((s) => s.joinStatus);
  const joinCode = useRound((s) => s.joinCode);
  const connection = useRound((s) => s.connection);
  const [ballCount, setBallCount] = useState(4);
  const [typedCode, setTypedCode] = useState('');

  const store = () => roundStore.getState();
  const newRound = async () => {
    await store().leave();
    const round = simulator.startRound({ ballCount });
    await store().join(round.joinCode);
  };
  // A round to join from Join a round: its code shows above, the app stays out of it.
  const startOnly = async () => {
    await store().leave();
    simulator.startRound({ ballCount });
  };
  const reset = async () => {
    await store().leave();
    simulator.reset();
  };
  const ended = sim?.endedBy != null;

  return (
    <View style={styles.screen}>
      <Ground />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + theme.spacing.xs,
          paddingBottom: insets.bottom + theme.spacing.xl,
          paddingHorizontal: theme.layout.screenInset,
          gap: theme.spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.row}>
          <DevButton label="Back" onPress={() => router.back()} />
          <ThemedText variant="button" accessibilityRole="header">
            Dev panel
          </ThemedText>
        </View>

        <Section title="Venue">
          <VenueSwitch />
        </Section>

        <Section title="Round">
          <ThemedText variant="bodySmall" color={theme.colors.textSecondary}>
            {`Join: ${joinStatus} · ${connection}${joinCode ? ` · code ${joinCode}` : ''}`}
            {sim
              ? `\nSimulated round: code ${sim.joinCode}, ${sim.ballCount} balls, seed ${sim.seed}`
              : ''}
          </ThemedText>
          <View style={styles.row}>
            {BALL_COUNTS.map((count) => (
              <DevButton
                key={count}
                label={`${count}`}
                selected={count === ballCount}
                onPress={() => setBallCount(count)}
              />
            ))}
          </View>
          <View style={styles.row}>
            <DevButton label="Join a new simulated round" onPress={() => void newRound()} />
          </View>
          <View style={styles.row}>
            <DevButton label="New round, join it on Join" onPress={() => void startOnly()} />
          </View>
          <View style={styles.row}>
            <TextInput
              value={typedCode}
              onChangeText={setTypedCode}
              placeholder="Code"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="number-pad"
              maxLength={4}
              accessibilityLabel="Join code"
              style={[
                theme.text.body,
                styles.input,
                {
                  color: theme.colors.text,
                  backgroundColor: theme.colors.field,
                  borderRadius: theme.radii.sm,
                  paddingHorizontal: theme.spacing.sm,
                },
              ]}
            />
            <DevButton label="Join code" onPress={() => void store().join(typedCode)} />
            <DevButton label="Leave" onPress={() => void store().leave()} />
          </View>
        </Section>

        <Section title={`Autoplay${sim ? ` · step ${sim.stepsDone}/${sim.stepsTotal}` : ''}`}>
          <View style={styles.row}>
            <DevButton
              label="Pause"
              selected={!!sim && !sim.playing}
              disabled={!sim}
              onPress={() => simulator.pause()}
            />
            {AUTOPLAY_SPEEDS.map((speed) => (
              <DevButton
                key={speed}
                label={`${speed}×`}
                selected={!!sim?.playing && sim.speed === speed}
                disabled={!sim || sim.finished}
                onPress={() => simulator.play(speed)}
              />
            ))}
            <DevButton
              label="Step"
              disabled={!sim || sim.finished}
              onPress={() => simulator.step()}
            />
          </View>
          <View style={styles.row}>
            <DevButton
              label="Phone joins"
              disabled={!sim}
              onPress={() => simulator.simulatePhoneJoin()}
            />
            <DevButton
              label="Next pick is taken first"
              selected={!!sim?.stealArmed}
              disabled={!sim}
              onPress={() => simulator.stealNextClaim(!sim?.stealArmed)}
            />
          </View>
          <View style={styles.row}>
            <DevButton
              label="End: balls returned"
              disabled={!sim || ended}
              onPress={() => simulator.endRound('ballsReturned')}
            />
            <DevButton
              label="End: desk"
              disabled={!sim || ended}
              onPress={() => simulator.endRound('desk')}
            />
          </View>
          <View style={styles.row}>
            <DevButton label="Reset" onPress={() => void reset()} />
          </View>
        </Section>

        <Section title="Sensors · the live ball (pause autoplay first)">
          <SensorButtons disabled={!sim || ended} />
        </Section>

        <Section title="Game state">
          <RoundReadout />
        </Section>

        <Section title="Other tools">
          <Link href="/dev/ball" style={[theme.text.caps, { color: theme.colors.text }]}>
            Ball spike
          </Link>
        </Section>
      </ScrollView>
    </View>
  );
}

/**
 * Sensor events by hand, for the ball whose turn it is: start the round, a stroke, holed, a hole
 * in one (holed before any stroke), strokes up to the cap; and a score fix on its last hole.
 */
function SensorButtons({ disabled }: { disabled: boolean }) {
  const game = useRound((s) => s.game);
  const round = useRound((s) => s.round);
  const cap = useRound((s) => s.rules.strokeCap);
  if (!game || !round) return null;
  const started = game.status !== 'notStarted';
  const ball = game.activeBall;
  const hole = game.currentHole;
  const strokes =
    ball && hole !== null
      ? (game.scores.find((s) => s.ball === ball)?.holes.find((h) => h.hole === hole)?.strokes ?? 0)
      : 0;
  const live = !disabled && started && ball !== null && hole !== null;
  // The live ball's hole before this one, for a score fix (Scores shows a fixed score's dot).
  const previous =
    ball && hole !== null
      ? (game.scores
          .find((s) => s.ball === ball)
          ?.holes.filter((h) => h.hole < hole && h.strokes > 0)
          .at(-1) ?? null)
      : null;
  const sense = (type: 'stroke' | 'ballHoled', times = 1) => {
    if (!ball || hole === null) return;
    for (let i = 0; i < times; i++) simulator.sense({ type, hole, ball });
  };
  return (
    <View style={styles.row}>
      <DevButton
        label="Ball on tee 1"
        disabled={disabled || started}
        onPress={() =>
          simulator.sense({
            type: 'ballAtTee',
            hole: round.course.holes[0].number,
            ball: round.balls[0].id,
          })
        }
      />
      <DevButton label="Stroke" disabled={!live} onPress={() => sense('stroke')} />
      <DevButton label="Holed" disabled={!live} onPress={() => sense('ballHoled')} />
      <DevButton
        label="Hole in one"
        disabled={!live || strokes > 0}
        onPress={() => sense('ballHoled')}
      />
      <DevButton
        label="Strokes to the cap"
        disabled={!live}
        onPress={() => sense('stroke', Math.max(1, cap - strokes))}
      />
      <DevButton
        label="Fix last hole +1"
        disabled={!live || previous === null}
        onPress={() => {
          if (!ball || previous === null) return;
          void roundStore
            .getState()
            .fixScore(previous.hole, ball, Math.min(cap, previous.strokes + 1));
        }}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <ThemedText variant="caps" color={theme.colors.textTertiary}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    minWidth: 88,
    height: 40,
  },
});
