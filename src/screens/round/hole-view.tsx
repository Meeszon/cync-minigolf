import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BallArt } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { FadeSwapView } from '@/components/motion';
import { motion } from '@/theme/motion';
import type { Round } from '@/domain';

import { HoleDial } from './hole-dial';
import { HoleRail } from './hole-rail';
import { InfoButton } from './info-button';
import { Dimmed, PlayerList } from './player-list';
import type { RoundGeometry } from './round-layout';
import type { RoundView } from './round-view';
import type { FixScore } from './use-fix-score';
import type { RoundPhaseName } from './use-round-phase';
import { WaitText } from './wait-text';

/** The hole (dial, label, list). Stays mounted and up to date while Scores shows. */
export function HoleView({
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
  const editing = fix.open;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <FadeSwapView
        shown={!editing}
        late
        timing={motion.holePicker.dial}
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
      <HoleRail
        shown={editing}
        instant={fix.instant}
        top={geometry.introTop}
        bottom={geometry.introBottom}
        cards={fix.view.cards}
        hole={fix.view.hole}
        caption={fix.view.caption}
        onGoTo={fix.goTo}
      />
      <Dimmed dimmed={couponTakeover}>
        <PlayerList
          view={view}
          phase={phase}
          bottom={listBottom}
          editing={editing}
          editInstant={fix.instant}
          editRowHeight={geometry.fixRowHeight}
          cells={fix.view.cells}
          onStep={fix.bump}
          onRestore={fix.restore}
        />
      </Dimmed>
    </View>
  );
}
