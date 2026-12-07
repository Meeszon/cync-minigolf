import { useCallback, useState } from 'react';
import { Keyboard, View } from 'react-native';

import { useTheme } from '@/theme/theme-provider';

import { PrimaryButton } from '../buttons/primary-button';
import { Sheet, SheetLine, SheetTitle } from './sheet';

export interface HelpCopy {
  /** The caps line at the top: the screen it explains. */
  label: string;
  title: string;
  lines: readonly string[];
}

export const HELP_BUTTON_LABEL = 'Help';
const GOT_IT = 'Got it';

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
  const theme = useTheme();
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={copy.title}>
      <SheetTitle>{copy.label}</SheetTitle>
      <View style={{ marginTop: theme.spacing.sm }}>
        <SheetTitle size="large">{copy.title}</SheetTitle>
      </View>
      {copy.lines.map((line) => (
        <SheetLine key={line}>{line}</SheetLine>
      ))}
      <PrimaryButton label={GOT_IT} onPress={onClose} style={{ marginTop: theme.spacing.xl }} />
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
