import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { closeOrder } from '@/navigation/order-page';
import { fillCard, useCardFill } from '@/order/card-fill';
import { useRound } from '@/round/app-round';
import { AUTOPLAY_SPEEDS } from '@/round/simulator/types';
import { useVenueStore } from '@/venue/venue-store';

import { CourseTee } from './course-tee';
import {
  backToJoin,
  couponHoleInOne,
  fillNames,
  finishedRound,
  freshRound,
  resetRound,
  sense,
  skipToRound,
  startRoundOnly,
} from './dev-actions';
import { BALL_COUNTS, HOLE_COUNTS, STRIP_VENUES, type Play } from './dev-options';
import { DevAction, DevSegmented, DevText, devColors, type DevOption } from './dev-ui';
import { simulatorControls } from './fake-controls';
import type { StripScreen } from './strip-plan';
import { useStripStore } from './strip-store';
import { turnControls } from './turn-controls';
import { useSimulator } from './use-simulator';

const PLAY_OPTIONS: DevOption<Play>[] = [
  { value: 'pause', label: '❚❚' },
  ...AUTOPLAY_SPEEDS.map((speed) => ({ value: speed, label: `${speed}×` })),
];

export function ScreenActions({ screen }: { screen: StripScreen }) {
  switch (screen) {
    case 'join':
      return <JoinActions />;
    case 'pick':
      return <PickActions />;
    case 'round':
      return <RoundActions />;
    case 'group':
      return <GroupActions />;
    case 'results':
      return <ResultsActions />;
    case 'returnBalls':
      return <ReturnBallsActions />;
    default:
      return null;
  }
}

function Pair({ children }: { children: ReactNode }) {
  return <View style={styles.pair}>{children}</View>;
}

// Read on press, so a pick made just before counts.
function newRound() {
  const { ballCount, holes } = useStripStore.getState();
  return { ballCount, holes };
}

function RoundSetup() {
  const ballCount = useStripStore((s) => s.ballCount);
  const setBallCount = useStripStore((s) => s.setBallCount);
  const holes = useStripStore((s) => s.holes);
  const setHoles = useStripStore((s) => s.setHoles);
  return (
    <Pair>
      <View style={styles.balls}>
        <DevSegmented
          compact
          accessibilityLabel="Balls"
          options={BALL_COUNTS}
          value={ballCount}
          onChange={setBallCount}
        />
      </View>
      <View style={styles.holes}>
        <DevSegmented
          compact
          accessibilityLabel="Holes"
          options={HOLE_COUNTS}
          value={holes}
          onChange={setHoles}
        />
      </View>
    </Pair>
  );
}

function JoinActions() {
  const sim = useSimulator();
  const [opened, setOpened] = useState<string | null>(null);
  const openCode = opened && sim?.joinCode === opened ? opened : null;
  return (
    <>
      <RoundSetup />
      <Pair>
        <DevAction
          compact
          grow
          tone="accent"
          label="New round"
          accessibilityLabel="Join a new simulated round"
          onPress={() => void freshRound('join', newRound())}
        />
        <DevAction
          compact
          grow
          label="→ Round"
          accessibilityLabel="New round, straight to the round"
          onPress={() => void freshRound('join', newRound(), true)}
        />
      </Pair>
      <DevAction
        compact
        label="Open round"
        accessibilityLabel="Open a new simulated round without joining it"
        onPress={() => void startRoundOnly(newRound()).then(setOpened)}
      />
      {openCode ? (
        <DevText size={16} mono weight="700" color={devColors.text} style={styles.code}>
          {`Code ${openCode}`}
        </DevText>
      ) : null}
    </>
  );
}

function PickActions() {
  const sim = useSimulator();
  return (
    <>
      <DevAction
        compact
        tone="accent"
        label="Skip to the round"
        accessibilityLabel="Take a ball, name it and go on to the round"
        onPress={() => void skipToRound()}
      />
      <Pair>
        <DevAction
          compact
          grow
          label="Fill names"
          accessibilityLabel="Name the balls nobody has named"
          onPress={fillNames}
        />
        <DevAction
          compact
          grow
          label="Phone joins"
          disabled={!sim}
          onPress={() => simulatorControls.simulatePhoneJoin()}
        />
      </Pair>
    </>
  );
}

function RoundActions() {
  const game = useRound((s) => s.game);
  const round = useRound((s) => s.round);
  const strokeCap = useRound((s) => s.rules.strokeCap);
  const sim = useSimulator();
  const ended = sim?.endedBy != null;
  const turn = turnControls(game, round, { simulated: !!sim, ended, strokeCap });
  const play: Play | null = !sim ? null : sim.playing ? sim.speed : 'pause';
  const playing = !!sim && !ended && game?.status !== 'ended';

  return (
    <>
      <CourseTee compact onTee={sense} />
      <Pair>
        {turn.canTee ? (
          <DevAction
            compact
            grow
            label="Tee"
            accessibilityLabel="Up ball on the tee"
            onPress={() => sense(turn.events.tee)}
          />
        ) : (
          <DevAction
            compact
            grow
            label="Stroke"
            disabled={!turn.canSense}
            onPress={() => sense(turn.events.stroke)}
          />
        )}
        <DevAction
          compact
          grow
          label="Holed"
          disabled={!turn.canSense}
          onPress={() => sense(turn.events.holed)}
        />
        <DevAction
          compact
          grow
          label="Other"
          accessibilityLabel="Another ball on the tee"
          disabled={!turn.canTeeOther}
          onPress={() => sense(turn.events.teeOther)}
        />
        <DevAction
          compact
          grow
          tone="accent"
          label="HIO"
          accessibilityLabel="Coupon hole in one"
          disabled={!playing}
          onPress={() => void couponHoleInOne()}
        />
      </Pair>
      <Pair>
        <DevAction
          compact
          tone="danger"
          label="End"
          accessibilityLabel="End the round (desk)"
          disabled={!sim || ended}
          onPress={() => simulatorControls.endRound('desk')}
        />
        <DevAction
          compact
          tone="accent"
          label="Finish"
          accessibilityLabel="Play the rest of the round at once"
          disabled={!playing}
          onPress={() => simulatorControls.playToEnd()}
        />
        <View style={styles.fill}>
          <DevSegmented
            compact
            accessibilityLabel="Autoplay"
            options={PLAY_OPTIONS}
            value={play}
            disabled={!sim}
            onChange={(value) => {
              if (value === 'pause') simulatorControls.pause();
              else simulatorControls.play(value);
            }}
          />
        </View>
      </Pair>
    </>
  );
}

function GroupActions() {
  const sim = useSimulator();
  return (
    <Pair>
      <DevAction
        compact
        grow
        label="Phone joins"
        disabled={!sim}
        onPress={() => simulatorControls.simulatePhoneJoin()}
      />
      <DevAction
        compact
        grow
        label="Fill names"
        accessibilityLabel="Name the balls nobody has named"
        onPress={fillNames}
      />
    </Pair>
  );
}

function ResultsActions() {
  return (
    <>
      <RoundSetup />
      <Pair>
        <DevAction
          compact
          grow
          tone="accent"
          label="New round"
          accessibilityLabel="Join a new simulated round"
          onPress={() => void freshRound('results', newRound())}
        />
        <DevAction compact grow label="Back to Join" onPress={backToJoin} />
      </Pair>
      <DevAction
        compact
        tone="accent"
        label="Finished round"
        accessibilityLabel="A new simulated round, played to the end, on to Results"
        onPress={() => void finishedRound('results', newRound())}
      />
    </>
  );
}

function ReturnBallsActions() {
  const sim = useSimulator();
  return (
    <>
      <DevAction
        compact
        tone="accent"
        label="Balls returned"
        accessibilityLabel="The desk checks the balls in"
        disabled={!sim || sim.endedBy != null}
        onPress={() => simulatorControls.endRound('ballsReturned')}
      />
      <ResultsActions />
    </>
  );
}

export function CardActions() {
  const formOpen = useCardFill((s) => s.formOpen);
  if (!formOpen) return null;
  return (
    <DevAction
      compact
      tone="accent"
      label="Fill card"
      accessibilityLabel="Fill in a test card"
      onPress={() =>
        fillCard({ number: '4242 4242 4242 4242', expires: '12/30', cvc: '123', zip: '10001' })
      }
    />
  );
}

export function AlwaysActions() {
  const venueId = useVenueStore((s) => s.venueId);
  const setVenueId = useVenueStore((s) => s.setVenueId);
  return (
    <View style={[styles.pair, styles.always]}>
      <View style={styles.fill}>
        <DevSegmented
          compact
          accessibilityLabel="Venue"
          options={STRIP_VENUES}
          value={venueId}
          onChange={setVenueId}
        />
      </View>
      <DevAction
        compact
        label="Panel"
        accessibilityLabel="Open the dev panel"
        onPress={() => {
          // The panel is a route, under the Order layer.
          closeOrder();
          router.push('/dev/panel');
        }}
      />
      <DevAction
        compact
        tone="danger"
        label="Reset"
        accessibilityLabel="Reset: leave and forget the simulated round"
        onPress={() => void resetRound()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  pair: {
    flexDirection: 'row',
    gap: 4,
  },
  balls: {
    flex: 5,
  },
  holes: {
    flex: 3,
  },
  code: {
    textAlign: 'center',
    paddingVertical: 2,
  },
  always: {
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: devColors.separator,
  },
});
