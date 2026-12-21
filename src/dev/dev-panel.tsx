import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roundStore, useRound } from '@/round/app-round';
import type { HoleCount } from '@/round/simulator';
import { AUTOPLAY_SPEEDS } from '@/round/simulator/types';
import { useVenueStore } from '@/venue/venue-store';

import {
  couponHoleInOne,
  fixLastHole,
  joinNewRound,
  replayLastHoleInOne,
  resetRound,
  sense,
  senseFromPanel,
  setCouponFeature,
  startRoundOnly,
} from './dev-actions';
import { CourseTee } from './course-tee';
import { ConnectionSection } from './connection-section';
import { BALL_COUNTS, HOLE_COUNTS, VENUES, type Play } from './dev-options';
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
import { simulatorControls } from './fake-controls';
import { couponCount, nameOf } from './format';
import { OrderSection } from './order-section';
import { RoundReadout } from './round-readout';
import { liveStrokes, turnControls } from './turn-controls';
import { useSimulator } from './use-simulator';

const PLAY_OPTIONS: DevOption<Play>[] = [
  { value: 'pause', label: 'Pause' },
  ...AUTOPLAY_SPEEDS.map((speed) => ({ value: speed, label: `${speed}×` })),
];

export function DevPanel() {
  const insets = useSafeAreaInsets();
  const sim = useSimulator();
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
  const [holes, setHoles] = useState<HoleCount>(18);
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
            sim
              ? `sim ${sim.joinCode} · ${sim.ballCount} balls · ${sim.holes} holes · seed ${sim.seed}`
              : 'no sim'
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
          <DevRow label="Holes">
            <DevSegmented
              accessibilityLabel="Holes"
              options={HOLE_COUNTS}
              value={holes}
              onChange={setHoles}
            />
          </DevRow>
          <DevActions>
            <DevAction
              tone="accent"
              label="Join a new simulated round"
              onPress={() => void joinNewRound({ ballCount, holes })}
            />
            <DevAction
              label="Open a round, join it by its code"
              onPress={() => void startRoundOnly({ ballCount, holes })}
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
                if (value === 'pause') simulatorControls.pause();
                else if (!sim?.finished) simulatorControls.play(value);
              }}
            />
          </DevRow>
          <DevRow label="One step" detail="Runs the next autoplay step now">
            <DevAction
              label="Step"
              disabled={!sim || sim.finished}
              onPress={() => simulatorControls.step()}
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
              label="Up ball on the tee"
              disabled={!turn.canTee}
              onPress={() => sense(turn.events.tee)}
            />
            <DevAction
              label="Another ball on the tee"
              disabled={!turn.canTeeOther}
              onPress={() => sense(turn.events.teeOther)}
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
              onPress={() => simulatorControls.playToNextHole()}
            />
            <DevAction
              label="To the last turn"
              disabled={!turn.canToLastTurn}
              onPress={() => simulatorControls.playToLastTurn()}
            />
            <DevAction
              label="Fix last hole +1"
              disabled={turn.previous === null || turn.previous.strokes >= strokeCap}
              onPress={() => {
                if (turn.ball && turn.previous) fixLastHole(turn.ball, turn.previous, strokeCap);
              }}
            />
          </DevActions>
          {round?.courses?.length ? (
            <DevRow label="Course" detail="A ball on that course's tee: the round moves to it">
              <CourseTee onTee={(events) => void senseFromPanel(events)} />
            </DevRow>
          ) : null}
        </DevSection>

        <DevSection
          title="Hole in one · coupon"
          detail={sim ? couponCount(sim.coupons) : 'no coupons'}
        >
          <DevActions first>
            <DevAction
              tone="accent"
              label="Hole in one"
              disabled={!turn.canHoleInOne}
              onPress={() => void senseFromPanel(turn.events.holed)}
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
              onPress={() => void senseFromPanel(turn.events.twoHolesInOne)}
            />
            <DevAction
              label="Replay last hole in one"
              disabled={!sim || (game?.holesInOne.length ?? 0) === 0}
              onPress={() => {
                router.back();
                void replayLastHoleInOne();
              }}
            />
          </DevActions>
          <DevRow label="Coupon feature" detail="Off: holes in one without the coupon">
            <DevSwitch
              accessibilityLabel="Coupon feature"
              value={couponOn}
              onChange={setCouponFeature}
            />
          </DevRow>
          <DevRow
            label="Redeem one (another phone)"
            detail="The oldest waiting, as Order's checkout on another phone"
          >
            <DevAction
              label="Redeem"
              disabled={!sim?.coupons.waiting}
              onPress={() => simulatorControls.redeemCouponElsewhere()}
            />
          </DevRow>
        </DevSection>

        <ConnectionSection />

        <OrderSection />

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
              onPress={() => simulatorControls.simulatePhoneJoin()}
            />
          </DevRow>
          <DevRow label="Next pick is taken first" detail="Another phone wins the race">
            <DevSwitch
              accessibilityLabel="Next pick is taken first"
              value={!!sim?.stealArmed}
              onChange={(armed) => {
                if (sim) simulatorControls.stealNextClaim(armed);
              }}
            />
          </DevRow>
        </DevSection>

        <DevSection title="End" detail={sim?.endedBy ? `ended: ${sim.endedBy}` : undefined}>
          <DevRow
            first
            label="Next round (another phone)"
            detail={sim?.dayPass ? 'Day pass: same balls, names and seats' : 'Not a day pass'}
          >
            <DevAction
              label="Next round"
              disabled={!sim?.dayPass || ended}
              onPress={() => simulatorControls.startNextRoundElsewhere()}
            />
          </DevRow>
          <DevActions>
            <DevAction
              label="End: balls returned"
              disabled={!sim || ended}
              onPress={() => simulatorControls.endRound('ballsReturned')}
            />
            <DevAction
              label="End: desk"
              disabled={!sim || ended}
              onPress={() => simulatorControls.endRound('desk')}
            />
          </DevActions>
        </DevSection>

        <DevSection title="Game state">
          <View style={styles.readout}>
            <RoundReadout />
          </View>
        </DevSection>
      </ScrollView>
    </View>
  );
}

function Summary() {
  const game = useRound((s) => s.game);
  const sim = useSimulator();
  const cells: [string, string][] = [
    ['hole', game?.currentHole != null ? String(game.currentHole) : '–'],
    ['live', game?.activeBall ? `${nameOf(game, game.activeBall)} (${liveStrokes(game)})` : '–'],
    ['status', game?.status ?? 'no round'],
    ['coupons', sim ? couponCount(sim.coupons) : '–'],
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
