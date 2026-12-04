// A plain debug readout of the game state, to watch a round autoplay on the phone.

import { Platform, StyleSheet, Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useRound } from '@/round/app-round';
import { useTheme } from '@/theme/theme-provider';

import { DevButton } from './dev-button';
import { formatEvent, formatHole, formatVsPar, nameOf } from './format';

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function RoundReadout() {
  const theme = useTheme();
  const game = useRound((s) => s.game);
  const round = useRound((s) => s.round);
  const events = useRound((s) => s.events);
  const claimedBall = useRound((s) => s.claimedBall);
  const claimBall = useRound((s) => s.claimBall);

  if (!game || !round) {
    return (
      <ThemedText variant="bodySmall" color={theme.colors.textSecondary}>
        No round. Join a simulated round above.
      </ThemedText>
    );
  }

  const hole = round.course.holes.find((h) => h.number === game.currentHole);
  const line = (text: string, key?: string) => (
    <Text key={key} style={[styles.mono, { color: theme.colors.text }]}>
      {text}
    </Text>
  );

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View>
        {line(`status    ${game.status}`)}
        {line(`hole      ${hole ? `${hole.number} (par ${hole.par})` : '–'}`)}
        {line(`active    ${nameOf(game, game.activeBall)}`)}
        {line(`up next   ${game.upNext.map((b) => nameOf(game, b)).join(', ') || '–'}`)}
        {line(
          `h-in-one  ${game.holesInOne.map((h) => `${nameOf(game, h.ball)} on ${h.hole}`).join(', ') || '–'}`,
        )}
      </View>

      <View style={{ gap: theme.spacing.xs }}>
        <ThemedText variant="caps" color={theme.colors.textTertiary}>
          Players and scores
        </ThemedText>
        {game.scores.map((score) => {
          const player = game.players.find((p) => p.ball === score.ball)!;
          const active = game.activeBall === score.ball;
          const front = score.holes.slice(0, 9).map(formatHole);
          const back = score.holes.slice(9).map(formatHole);
          const tags = [
            player.claimed ? 'claimed' : 'open seat',
            claimedBall === score.ball ? 'this phone' : null,
          ].filter(Boolean);
          return (
            <View key={score.ball} style={styles.player}>
              <View style={styles.playerHeader}>
                <View style={styles.flex}>
                  {line(
                    `${active ? '▶ ' : '  '}${player.name} (${score.ball}) ${score.total} ${formatVsPar(score.vsPar)} · ${score.holesPlayed} holes`,
                  )}
                  {line(`  ${tags.join(', ')}`)}
                </View>
                {!player.claimed && claimedBall === null ? (
                  <DevButton label="Claim" onPress={() => void claimBall(score.ball)} />
                ) : null}
              </View>
              {line(`  1-9   ${front.map((c) => c.padEnd(3)).join('')}`)}
              {line(`  10-18 ${back.map((c) => c.padEnd(3)).join('')}`)}
            </View>
          );
        })}
        {line('* hole in one  c capped  > left  ! fixed  ~ playing')}
      </View>

      <View>
        <ThemedText variant="caps" color={theme.colors.textTertiary}>
          Ranking
        </ThemedText>
        {game.ranking.map((r) =>
          line(
            `${String(r.rank).padStart(2)}. ${nameOf(game, r.ball)}  ${formatVsPar(r.vsPar)} (${r.total})`,
            r.ball,
          ),
        )}
      </View>

      <View>
        <ThemedText variant="caps" color={theme.colors.textTertiary}>
          Last events ({events.length})
        </ThemedText>
        {events
          .slice(-8)
          .reverse()
          .map((event) => line(formatEvent(event, game), String(event.seq)))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mono: {
    fontFamily: mono,
    fontSize: 11,
    lineHeight: 16,
  },
  player: {
    gap: 2,
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
});
