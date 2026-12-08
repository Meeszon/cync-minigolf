import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { HeaderSwap } from '@/components/screen/header-swap';
import { ScreenHeader } from '@/components/screen/screen-header';

export const RESULTS_HEADER_COPY = {
  title: 'Results',
  close: 'Close',
  back: 'Back',
  share: 'Share',
} as const;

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
  const copy = RESULTS_HEADER_COPY;
  return (
    <ScreenHeader
      title={copy.title}
      left={
        <HeaderSwap
          swapped={!firstStep}
          before={<RoundIconButton icon="dismiss" label={copy.close} onPress={onClose} />}
          after={<RoundIconButton icon="back" label={copy.back} onPress={onBack} />}
        />
      }
      right={<RoundIconButton icon="share" label={copy.share} onPress={onShare} />}
    />
  );
}
