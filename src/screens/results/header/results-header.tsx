import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { HeaderSwap } from '@/components/screen/header-swap';
import { ScreenHeader } from '@/components/screen/screen-header';

/** × on the podium; on the later steps a chevron back to the step before. */
export function ResultsHeader({
  firstStep,
  onClose,
  onBack,
  onShare,
}: {
  firstStep: boolean;
  onClose: () => void;
  onBack: () => void;
  onShare: () => void;
}) {
  const copy = useCopy();
  return (
    <ScreenHeader
      title={copy.results.title}
      left={
        <HeaderSwap
          swapped={!firstStep}
          before={<RoundIconButton icon="dismiss" label={copy.common.close} onPress={onClose} />}
          after={<RoundIconButton icon="back" label={copy.results.back} onPress={onBack} />}
        />
      }
      right={<RoundIconButton icon="share" label={copy.results.share} onPress={onShare} />}
    />
  );
}
