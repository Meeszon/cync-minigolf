import type { RefObject } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import type { BallArt } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { FadeSwapView, useGlideSwap } from '@/components/motion';
import type { Round } from '@/domain';

import { FixIntro } from './fix-intro';
import { HoleDial } from './hole-dial';
import { InfoButton } from './info-button';
import { Dimmed, PlayerList } from './player-list';
import type { RoundGeometry } from './round-layout';
import type { RoundView } from './round-view';
import type { FixScore } from './use-fix-score';
import type { RoundPhaseName } from './use-round-phase';
import { WaitText } from './wait-text';

/**
 * The hole (the dial, the label, the list): glides out 12 up as Scores comes in, and back in from
 * 24 above as it goes (the walkthrough's glideView, the Glide's own timings). It stays mounted and
 * keeps up with the game while hidden, so it is there the moment it comes back.
 */
export function HoleView({
  shown,
  dial,
  art,
  round,
  view,
  geometry,
  canvasBottom,
  listBottom,
  phase,
  flash,
  infoShown,
  onInfo,
  fix,
  makingRoom,
  momentsPassed,
  couponTakeover,
}: {
  shown: boolean;
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  round: Round;
  view: RoundView;
  geometry: RoundGeometry;
  canvasBottom: number;
  listBottom: number;
  phase: RoundPhaseName;
  flash: boolean;
  infoShown: boolean;
  onInfo: () => void;
  fix: FixScore;
  makingRoom: boolean;
  momentsPassed: number;
  couponTakeover: boolean;
}) {
  const style = useGlideSwap(shown, shown ? -1 : 1);
  const editing = fix.open;
  return (
    <Animated.View
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[StyleSheet.absoluteFill, style]}
    >
      {/* The dial and its label fade out while Fix a score is open (and keep up meanwhile). */}
      <FadeSwapView
        shown={!editing}
        instant={fix.instant}
        pointerEvents="box-none"
        style={StyleSheet.absoluteFill}
      >
        <HoleDial
          dial={dial}
          art={art}
          round={round}
          view={view}
          geometry={geometry}
          canvasBottom={canvasBottom}
          phase={phase}
          flash={flash}
          makingRoom={makingRoom}
          momentsPassed={momentsPassed}
        />
      </FadeSwapView>
      <WaitText waiting={phase === 'wait'} top={geometry.waitTextTop} />
      <InfoButton shown={infoShown} x={geometry.cx} y={geometry.spotY} onPress={onInfo} />
      <FixIntro
        shown={editing}
        instant={fix.instant}
        top={geometry.introTop}
        bottom={geometry.introBottom}
        hole={fix.view.hole}
        canUndo={fix.view.canUndo}
        hint={fix.view.hint}
        onUndo={fix.undo}
      />
      <Dimmed dimmed={couponTakeover}>
        <PlayerList
          view={view}
          phase={phase}
          bottom={listBottom}
          editing={editing}
          editInstant={fix.instant}
          cells={fix.view.cells}
          onStep={fix.bump}
        />
      </Dimmed>
    </Animated.View>
  );
}
