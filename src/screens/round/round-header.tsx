import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { HeaderSwap } from '@/components/screen/header-swap';
import { ScreenHeader } from '@/components/screen/screen-header';
import { HELP_BUTTON_LABEL } from '@/components/sheet/help-sheet';

import { FIX_COPY } from './fix-intro';
import { ROUND_COPY } from './round-copy';
import type { FixScore } from './use-fix-score';

/**
 * While a score is being fixed, ×, the hole stepper and ✓ take the header's places. Until the
 * round is live, Help holds Fix a score's place, so the corner is never empty.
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
  onHelp,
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
  onHelp: () => void;
  onOpenFix: () => void;
}) {
  const editing = fix.open;
  // OPEN: Not started header.
  return (
    <ScreenHeader
      left={
        <HeaderSwap
          swapped={editing}
          before={<RoundIconButton icon="group" label={ROUND_COPY.group} onPress={onGroup} />}
          after={<RoundIconButton icon="close" label={FIX_COPY.cancel} onPress={fix.cancel} />}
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
          swapped={editing}
          before={
            <HeaderSwap
              swapped={live}
              before={
                <RoundIconButton icon="question" label={HELP_BUTTON_LABEL} onPress={onHelp} />
              }
              after={
                <RoundIconButton icon="fixScore" label={ROUND_COPY.fixScore} onPress={onOpenFix} />
              }
            />
          }
          after={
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
