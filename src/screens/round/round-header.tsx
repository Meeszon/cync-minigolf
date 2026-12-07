import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { FadeSwapView } from '@/components/motion';
import { ScreenHeader } from '@/components/screen/screen-header';

import { FIX_COPY } from './fix-intro';
import { ROUND_COPY } from './round-copy';
import type { FixScore } from './use-fix-score';

/**
 * The round's header: Your group, the Hole N ⇄ Scores switch and the pen; while a score is being
 * fixed, ×, the hole stepper and ✓ in their places.
 */
export function RoundHeader({
  fix,
  hole,
  started,
  live,
  showScores,
  switchLabel,
  onToggleScores,
  onGroup,
  onOpenFix,
}: {
  fix: FixScore;
  hole: number;
  started: boolean;
  live: boolean;
  showScores: boolean;
  switchLabel: string;
  onToggleScores: () => void;
  onGroup: () => void;
  onOpenFix: () => void;
}) {
  const editing = fix.open;
  // OPEN: Not started header. The walkthrough's buttons: Your group, and Fix a score.
  return (
    <ScreenHeader
      left={
        <HeaderSwap
          editing={editing}
          reading={<RoundIconButton icon="group" label={ROUND_COPY.group} onPress={onGroup} />}
          editor={<RoundIconButton icon="close" label={FIX_COPY.cancel} onPress={fix.cancel} />}
        />
      }
      title={`Hole ${editing ? fix.view.hole : hole}`}
      titleKey="hole"
      // The chevron shows once the round is on; then the title swaps Hole N ⇄ Scores.
      chevron={started}
      altTitle={ROUND_COPY.scores}
      showAlt={showScores}
      onTitlePress={started ? onToggleScores : undefined}
      titleAccessibilityLabel={switchLabel}
      stepper={{
        shown: editing,
        canPrevious: fix.view.canPrevious,
        canNext: fix.view.canNext,
        onPrevious: () => fix.step(-1),
        onNext: () => fix.step(1),
        previousLabel: FIX_COPY.previous,
        nextLabel: FIX_COPY.next,
      }}
      // The pen shows once the ball is on the tee (the walkthrough's edReady).
      right={
        <HeaderSwap
          editing={editing}
          reading={
            <View style={{ opacity: live ? 1 : 0 }} pointerEvents={live ? 'auto' : 'none'}>
              <RoundIconButton
                icon="fixScore"
                label={ROUND_COPY.fixScore}
                disabled={!live}
                onPress={onOpenFix}
              />
            </View>
          }
          editor={
            <RoundIconButton
              icon="check"
              variant="white"
              label={FIX_COPY.done}
              onPress={fix.done}
            />
          }
        />
      }
    />
  );
}

/**
 * A header button and the one Fix a score puts in its place (Your group ⇄ ×, the pen ⇄ ✓), in one
 * spot: the one going fades out (200 ms), the other in (280 ms from 60), so the spot is never
 * empty and nothing moves.
 */
function HeaderSwap({
  editing,
  reading,
  editor,
}: {
  editing: boolean;
  reading: ReactNode;
  editor: ReactNode;
}) {
  return (
    <View>
      <FadeSwapView shown={!editing}>{reading}</FadeSwapView>
      <FadeSwapView shown={editing} late style={StyleSheet.absoluteFill}>
        {editor}
      </FadeSwapView>
    </View>
  );
}
