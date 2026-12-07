// DEV TOOL: the dev panel (plan step 3). Drives the simulated round and shows the game state.
// Left out of production builds: its route renders it only when __DEV__. Plain debug UI in the
// dev tools' own look (dev-ui.tsx), not the product's.

import { router } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roundStore, simulator, useRound } from '@/round/app-round';
import { AUTOPLAY_SPEEDS, type AutoplaySpeed } from '@/round/simulator';
import { useVenueStore } from '@/venue/venue-store';
import { venueIds, venues } from '@/venue/venues';

import {
  couponHoleInOne,
  fixLastHole,
  joinNewRound,
  replayLastHoleInOne,
  resetRound,
  sense,
  setCouponFeature,
  startRoundOnly,
} from './dev-actions';
import {
  DevAction,
  DevActions,
  DevRow,
  DevSection,
  DevSegmented,
  DevSwitch,
  DevText,
  devColors,
  devMono,
  type DevOption,
} from './dev-ui';
import { nameOf } from './format';
import { RoundReadout } from './round-readout';
import { liveStrokes, turnControls } from './turn-controls';

const BALL_COUNTS: DevOption<number>[] = [2, 3, 4, 5, 6].map((n) => ({ value: n, label: `${n}` }));
type Play = 'pause' | AutoplaySpeed;
const PLAY_OPTIONS: DevOption<Play>[] = [
  { value: 'pause', label: 'Pause' },
  ...AUTOPLAY_SPEEDS.map((speed) => ({ value: speed, label: `${speed}×` })),
];
const VENUES = venueIds.map((id) => ({ value: id, label: venues[id].name }));

export function DevPanel() {
  const insets = useSafeAreaInsets();
  const sim = useSyncExternalStore(simulator.subscribeStatus, simulator.getStatus);
  const joinStatus = useRound((s) => s.joinStatus);
  const joinCode = useRound((s) => s.joinCode);
  const connection = useRound((s) => s.connection);
  const game = useRound((s) => s.game);
  const round = useRound((s) => s.round);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const venueId = useVenueStore((s) => s.venueId);
  const setVenueId = useVenueStore((s) => s.setVenueId);
  const couponOn = useVenueStore((s) => s.featureOverrides.coupon !== false);
  const [ballCount, setBallCount] = useState(4);
  const [typedCode, setTypedCode] = useState('');

  const ended = sim?.endedBy != null;
  const turn = turnControls(game, round, { simulated: !!sim, ended, strokeCap });
  const play: Play | null = !sim ? null : sim.playing ? sim.speed : 'pause';
  const store = () => roundStore.getState();

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          hitSlop={8}
          style={styles.back}
        >
          <DevText color={devColors.accent} weight="600">
            ‹ Back
          </DevText>
        </Pressable>
        <DevText weight="700" style={styles.title} accessibilityRole="header">
          Dev panel
        </DevText>
        <View style={styles.back} />
      </View>
      <Summary />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <DevSection
          title="Round"
          detail={
            sim ? `sim ${sim.joinCode} · ${sim.ballCount} balls · seed ${sim.seed}` : 'no sim'
          }
        >
          <DevRow
            first
            label="Join"
            detail={`${joinStatus} · ${connection}${joinCode ? ` · code ${joinCode}` : ''}`}
          />
          <DevRow label="Balls">
            <DevSegmented
              accessibilityLabel="Balls"
              options={BALL_COUNTS}
              value={ballCount}
              onChange={setBallCount}
            />
          </DevRow>
          <DevActions>
            <DevAction
              tone="accent"
              label="Join a new simulated round"
              onPress={() => void joinNewRound(ballCount)}
            />
            <DevAction
              label="New round, join it on Join"
              onPress={() => void startRoundOnly(ballCount)}
            />
          </DevActions>
          <DevActions>
            <TextInput
              value={typedCode}
              onChangeText={setTypedCode}
              placeholder="Code"
              placeholderTextColor={devColors.secondary}
              keyboardType="number-pad"
              maxLength={4}
              accessibilityLabel="Join code"
              style={styles.input}
            />
            <DevAction label="Join code" onPress={() => void store().join(typedCode)} />
            <DevAction label="Leave" onPress={() => void store().leave()} />
            <DevAction tone="danger" label="Reset" onPress={() => void resetRound()} />
          </DevActions>
        </DevSection>

        <DevSection
          title="Autoplay"
          detail={sim ? `step ${sim.stepsDone}/${sim.stepsTotal}` : undefined}
        >
          <DevRow first label="Speed">
            <DevSegmented
              accessibilityLabel="Autoplay"
              options={PLAY_OPTIONS}
              value={play}
              disabled={!sim}
              onChange={(value) => {
                if (value === 'pause') simulator.pause();
                else if (!sim?.finished) simulator.play(value);
              }}
            />
          </DevRow>
          <DevRow label="One step" detail="Runs the next autoplay step now">
            <DevAction
              label="Step"
              disabled={!sim || sim.finished}
              onPress={() => simulator.step()}
            />
          </DevRow>
        </DevSection>

        <DevSection
          title="Sensors · turn"
          detail={turn.ball && game ? `${nameOf(game, turn.ball)} · hole ${turn.hole}` : undefined}
        >
          <DevRow first label="The live ball" detail="Pause autoplay first to play by hand" />
          <DevActions>
            <DevAction
              label="Ball on tee 1"
              disabled={!turn.canTee}
              onPress={() => sense(turn.events.tee)}
            />
            <DevAction
              label="Stroke"
              disabled={!turn.canSense}
              onPress={() => sense(turn.events.stroke)}
            />
            <DevAction
              label="Holed"
              disabled={!turn.canSense}
              onPress={() => sense(turn.events.holed)}
            />
            <DevAction
              label="Strokes to the cap"
              disabled={!turn.canSense}
              onPress={() => sense(turn.events.toCap)}
            />
            <DevAction
              label="Next hole"
              disabled={!sim || ended || game?.status === 'ended'}
              onPress={() => simulator.playToNextHole()}
            />
            <DevAction
              label="To the last turn"
              disabled={!turn.canToLastTurn}
              onPress={() => simulator.playToLastTurn()}
            />
            <DevAction
              label="Fix last hole +1"
              disabled={turn.previous === null || turn.previous.strokes >= strokeCap}
              onPress={() => {
                if (turn.ball && turn.previous) fixLastHole(turn.ball, turn.previous, strokeCap);
              }}
            />
          </DevActions>
        </DevSection>

        <DevSection title="Hole in one · coupon" detail={`coupon ${sim?.coupon ?? 'none'}`}>
          <DevActions first>
            <DevAction
              tone="accent"
              label="Hole in one"
              disabled={!turn.canHoleInOne}
              onPress={() => sense(turn.events.holed)}
            />
            <DevAction
              tone="accent"
              label="Coupon hole in one"
              disabled={!sim || ended || game?.status === 'ended'}
              onPress={() => {
                router.back();
                void couponHoleInOne();
              }}
            />
            <DevAction
              tone="accent"
              label="Two holes in one"
              disabled={turn.events.twoHolesInOne.length === 0}
              onPress={() => sense(turn.events.twoHolesInOne)}
            />
            <DevAction
              label="Replay last hole in one"
              disabled={!sim || (game?.holesInOne.length ?? 0) === 0}
              onPress={() => void replayLastHoleInOne()}
            />
          </DevActions>
          <DevRow label="Coupon feature" detail="Off: a first hole in one without the coupon">
            <DevSwitch
              accessibilityLabel="Coupon feature"
              value={couponOn}
              onChange={setCouponFeature}
            />
          </DevRow>
          <DevRow label="Redeem it (another phone)" detail="Order's checkout on another phone">
            <DevAction
              label="Redeem"
              disabled={sim?.coupon !== 'waiting'}
              onPress={() => simulator.redeemCouponElsewhere()}
            />
          </DevRow>
        </DevSection>

        <DevSection title="Venue">
          <DevRow first label="Venue">
            <DevSegmented
              accessibilityLabel="Venue"
              options={VENUES}
              value={venueId}
              onChange={setVenueId}
            />
          </DevRow>
        </DevSection>

        <DevSection title="Phones joining">
          <DevRow first label="Phone joins" detail="Another phone takes an open seat">
            <DevAction
              label="Join"
              accessibilityLabel="Phone joins"
              disabled={!sim}
              onPress={() => simulator.simulatePhoneJoin()}
            />
          </DevRow>
          <DevRow label="Next pick is taken first" detail="Another phone wins the race">
            <DevSwitch
              accessibilityLabel="Next pick is taken first"
              value={!!sim?.stealArmed}
              onChange={(armed) => {
                if (sim) simulator.stealNextClaim(armed);
              }}
            />
          </DevRow>
        </DevSection>

        <DevSection title="End" detail={sim?.endedBy ? `ended: ${sim.endedBy}` : undefined}>
          <DevActions first>
            <DevAction
              label="End: balls returned"
              disabled={!sim || ended}
              onPress={() => simulator.endRound('ballsReturned')}
            />
            <DevAction
              label="End: desk"
              disabled={!sim || ended}
              onPress={() => simulator.endRound('desk')}
            />
          </DevActions>
        </DevSection>

        <DevSection title="Game state">
          <View style={styles.readout}>
            <RoundReadout />
          </View>
        </DevSection>

        <DevSection title="Other tools">
          <Pressable accessibilityRole="link" onPress={() => router.push('/dev/ball')}>
            <DevRow first label="Ball spike">
              <DevText color={devColors.secondary}>›</DevText>
            </DevRow>
          </Pressable>
        </DevSection>
      </ScrollView>
    </View>
  );
}

/** One line at the top: hole, live ball, status, coupon, autoplay. */
function Summary() {
  const game = useRound((s) => s.game);
  const sim = useSyncExternalStore(simulator.subscribeStatus, simulator.getStatus);
  const cells: [string, string][] = [
    ['hole', game?.currentHole != null ? String(game.currentHole) : '–'],
    ['live', game?.activeBall ? `${nameOf(game, game.activeBall)} (${liveStrokes(game)})` : '–'],
    ['status', game?.status ?? 'no round'],
    ['coupon', sim?.coupon ?? '–'],
    ['auto', sim ? (sim.playing ? `${sim.speed}×` : 'paused') : '–'],
  ];
  return (
    <View style={styles.summary}>
      {cells.map(([label, value]) => (
        <View key={label} style={styles.cell}>
          <DevText size={10} color={devColors.secondary} style={styles.cellLabel}>
            {label}
          </DevText>
          <DevText size={12} mono numberOfLines={1}>
            {value}
          </DevText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: devColors.background,
  },
  top: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  back: {
    width: 72,
    height: 44,
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  summary: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: devColors.separator,
  },
  cell: {
    flexShrink: 1,
  },
  cellLabel: {
    textTransform: 'uppercase',
  },
  content: {
    padding: 16,
    gap: 20,
  },
  input: {
    minWidth: 88,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: devColors.raised,
    color: devColors.text,
    fontSize: 15,
    fontFamily: devMono,
  },
  readout: {
    padding: 12,
  },
});
