import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BallArt } from '@/components/ball';
import type { BallDialHandle } from '@/components/dial/ball-dial';
import { FadeSwapView } from '@/components/motion';
import { motion } from '@/theme/motion';
import type { Round } from '@/domain';

import { HoleRail } from '../fix/hole-rail';
import type { FixScore } from '../fix/use-fix-score';
import type { RoundGeometry } from '../round-layout';
import type { RoundView } from '../round-view';
import type { RoundPhaseName } from '../use-round-phase';
import { HoleDial } from './hole-dial';
import { Dimmed, PlayerList } from './player-list';

export function HoleView({
  dial,
  art,
  round,
  view,
  geometry,
  canvasBottom,
  listBottom,
  phase,
  fix,
  makingRoom,
  momentsPassed,
  couponTakeover,
  spinnable,
}: {
  dial: RefObject<BallDialHandle | null>;
  art: BallArt | null;
  round: Round;
  view: RoundView;
  geometry: RoundGeometry;
  canvasBottom: number;
  listBottom: number;
  phase: RoundPhaseName;
  fix: FixScore;
  makingRoom: boolean;
  momentsPassed: number;
  couponTakeover: boolean;
  spinnable: boolean;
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
          makingRoom={makingRoom}
          momentsPassed={momentsPassed}
          spinnable={spinnable}
        />
      </FadeSwapView>
      <HoleRail
        shown={editing}
        instant={fix.instant}
        top={geometry.railTop}
        captionTop={geometry.captionTop}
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
          rowHeight={geometry.rowHeight}
          editRowHeight={geometry.fixRowHeight}
          cells={fix.view.cells}
          onStep={fix.bump}
        />
      </Dimmed>
    </View>
  );
}
