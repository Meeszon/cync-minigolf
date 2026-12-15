import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';

import { useCopy } from '@/copy';
import { useTheme } from '@/theme/theme-provider';

import { PrimaryButton } from '../buttons/primary-button';
import { Sheet, SheetLine, SheetTitle } from './sheet';

export interface HelpCopy {
  /** The caps line at the top: the screen it explains. */
  label: string;
  lines: readonly string[];
}

/** What a header's ? opens: a few lines about the screen it is on. */
export function HelpSheet({
  copy,
  open,
  onClose,
}: {
  copy: HelpCopy;
  open: boolean;
  onClose: () => void;
}) {
  const words = useCopy();
  const theme = useTheme();
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={copy.label}>
      <SheetTitle>{copy.label}</SheetTitle>
      {copy.lines.map((line) => (
        <SheetLine key={line}>{line}</SheetLine>
      ))}
      <PrimaryButton
        label={words.common.gotIt}
        onPress={onClose}
        style={{ marginTop: theme.spacing.xl }}
      />
    </Sheet>
  );
}

/** Opening it puts the keyboard away first, which also sends a name being typed. */
export function useHelpSheet() {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => {
    Keyboard.dismiss();
    setOpen(true);
  }, []);
  const hide = useCallback(() => setOpen(false), []);
  return { open, show, hide };
}
