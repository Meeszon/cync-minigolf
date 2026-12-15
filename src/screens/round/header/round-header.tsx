import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { HeaderSwap } from '@/components/screen/header-swap';
import { HeaderToggle } from '@/components/screen/header-toggle';
import { ScreenHeader } from '@/components/screen/screen-header';

import type { FixScore } from '../fix/use-fix-score';

const VS_PAR_ICON = 18;

/**
 * The hole and Scores, side by side under one header. Until the round is live, the ? (the
 * instruction video) holds the pen's place, so the corner is never empty.
 */
export function RoundHeader({
  fix,
  hole,
  live,
  showScores,
  vsPar,
  onVsPar,
  onTitle,
  onGroup,
  onHelp,
  onOpenFix,
}: {
  fix: FixScore;
  hole: number;
  live: boolean;
  showScores: boolean;
  vsPar: boolean;
  onVsPar: () => void;
  /** "Hole N": opens and closes the hole picker. */
  onTitle: () => void;
  onGroup: () => void;
  onHelp: () => void;
  onOpenFix: () => void;
}) {
  const copy = useCopy();
  const editing = fix.open;
  const shownHole = editing ? fix.view.hole : hole;
  // OPEN: Not started header.
  return (
    <ScreenHeader
      left={
        <HeaderSwap
          swapped={editing}
          before={<RoundIconButton icon="group" label={copy.round.group} onPress={onGroup} />}
          after={
            <RoundIconButton icon="dismiss" label={copy.round.fix.cancel} onPress={fix.cancel} />
          }
        />
      }
      title={copy.round.hole(shownHole)}
      titleKey="hole"
      titleDir={vsPar ? 1 : -1}
      chevron={live}
      open={editing}
      onTitlePress={live ? onTitle : undefined}
      titleAccessibilityLabel={copy.round.holeTitle(shownHole, editing)}
      sideTitle={vsPar ? copy.round.vsPar : copy.round.scores}
      onSide={showScores}
      right={
        <HeaderSwap
          swapped={showScores}
          before={
            <HeaderSwap
              swapped={editing}
              before={
                <HeaderSwap
                  swapped={live}
                  before={
                    <RoundIconButton icon="question" label={copy.common.help} onPress={onHelp} />
                  }
                  after={
                    <RoundIconButton
                      icon="fixScore"
                      label={copy.round.fixScore}
                      onPress={onOpenFix}
                    />
                  }
                />
              }
              after={
                <RoundIconButton
                  icon="check"
                  variant="white"
                  label={copy.round.fix.done}
                  onPress={fix.done}
                />
              }
            />
          }
          after={
            <HeaderToggle
              icon="diff"
              iconSize={VS_PAR_ICON}
              label={copy.round.vsParButton}
              on={vsPar}
              onPress={onVsPar}
            />
          }
        />
      }
    />
  );
}
