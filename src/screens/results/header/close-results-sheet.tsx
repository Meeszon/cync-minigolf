import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { Sheet, SheetLine, SheetTitle } from '@/components/sheet/sheet';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';

/** What Results' × asks first. */
export function CloseResultsSheet({
  open,
  ballsOut,
  onStay,
  onClose,
}: {
  open: boolean;
  ballsOut: boolean;
  onStay: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const copy = useCopy().results.close;
  return (
    <Sheet open={open} onClose={onStay} accessibilityLabel={copy.title}>
      <SheetTitle>{copy.title}</SheetTitle>
      <SheetLine>{copy.gone}</SheetLine>
      {ballsOut ? <SheetLine>{copy.ballsNext}</SheetLine> : null}
      <PrimaryButton
        label={copy.close}
        onPress={onClose}
        style={{ marginTop: theme.spacing.xl }}
        testID="results-close-confirm"
      />
      <TextButton
        label={copy.stay}
        onPress={onStay}
        height={RESULTS.textButtonHeight}
        style={{ marginTop: RESULTS.closeSheet.buttonGap }}
      />
    </Sheet>
  );
}
