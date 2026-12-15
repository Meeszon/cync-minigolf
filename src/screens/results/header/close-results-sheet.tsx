import { PrimaryButton } from '@/components/buttons/primary-button';
import { TextButton } from '@/components/buttons/text-button';
import { Sheet, SheetLine, SheetTitle } from '@/components/sheet/sheet';
import { useTheme } from '@/theme/theme-provider';

import { RESULTS } from '../results-layout';

// OPEN: Help copy (the close warning), written by us, for the designer and venue to confirm.
export const CLOSE_RESULTS_COPY = {
  label: 'Close results?',
  gone: 'You won’t be able to open these results again.',
  ballsNext: 'Next, bring your balls back to the front desk.',
  close: 'Close results',
  stay: 'Stay',
} as const;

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
  const copy = CLOSE_RESULTS_COPY;
  return (
    <Sheet open={open} onClose={onStay} accessibilityLabel={copy.label}>
      <SheetTitle>{copy.label}</SheetTitle>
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
