import { StyleSheet, Text, View } from 'react-native';

import { useRound } from '@/round/app-round';

import { DevButton } from './dev-button';
import { DevText, devColors, devMono } from './dev-ui';
import { formatEvent, formatHole, formatVsPar, nameOf } from './format';

function Caption({ children }: { children: string }) {
  return (
    <DevText size={11} weight="600" color={devColors.secondary} style={styles.caps}>
      {children}
    </DevText>
  );
}

export function RoundReadout() {
  const game = useRound((s) => s.game);
  const round = useRound((s) => s.round);
  const events = useRound((s) => s.events);
  const claimedBall = useRound((s) => s.claimedBall);
  const claimBall = useRound((s) => s.claimBall);

  if (!game || !round) {
    return (
      <DevText size={13} color={devColors.secondary}>
        No round. Join a simulated round above.
      </DevText>
    );
  }

  const hole = round.course.holes.find((h) => h.number === game.currentHole);
  const line = (text: string, key?: string) => (
    <Text key={key} style={[styles.mono, { color: devColors.text }]}>
      {text}
    </Text>
  );

  return (
    <View style={styles.blocks}>
      <View>
        {line(`status    ${game.status}`)}
        {line(`hole      ${hole ? `${hole.number} (par ${hole.par})` : '–'}`)}
        {line(`up        ${nameOf(game, game.activeBall)}${game.activeOnTee ? '' : ' (to tee)'}`)}
        {line(`up next   ${game.upNext.map((b) => nameOf(game, b)).join(', ') || '–'}`)}
        {line(
          `h-in-one  ${game.holesInOne.map((h) => `${nameOf(game, h.ball)} on ${h.hole}`).join(', ') || '–'}`,
        )}
        {line(
          `coupon    ${game.coupon ? `${nameOf(game, game.coupon.ball)} on ${game.coupon.hole}${game.coupon.redeemed ? ', redeemed' : ', waiting'}` : '–'}`,
        )}
      </View>

      <View style={styles.player}>
        <Caption>Players and scores</Caption>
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
              {back.length > 0
                ? line(`  10-${9 + back.length} ${back.map((c) => c.padEnd(3)).join('')}`)
                : null}
            </View>
          );
        })}
        {line('* hole in one  c capped  > left  ! fixed  ~ playing')}
      </View>

      <View>
        <Caption>Ranking</Caption>
        {game.ranking.map((r) =>
          line(
            `${String(r.rank).padStart(2)}. ${nameOf(game, r.ball)}  ${formatVsPar(r.vsPar)} (${r.total})`,
            r.ball,
          ),
        )}
      </View>

      <View>
        <Caption>{`Last events (${events.length})`}</Caption>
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
    fontFamily: devMono,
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
  caps: {
    textTransform: 'uppercase',
  },
  blocks: {
    gap: 8,
  },
});
