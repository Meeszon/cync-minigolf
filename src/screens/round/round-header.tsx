import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { FadeSwapView } from '@/components/motion';
import { ScreenHeader } from '@/components/screen/screen-header';

import { FIX_COPY } from './fix-intro';
import { ROUND_COPY } from './round-copy';
import type { FixScore } from './use-fix-score';

/** While a score is being fixed, Ã—, the hole stepper and âœ“ take the header's places. */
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
  // OPEN: Not started header.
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

/** Two buttons in one spot: the one going fades out as the other fades in, so it's never empty. */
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
