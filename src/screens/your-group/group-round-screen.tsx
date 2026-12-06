import { useCallback, useRef, useState } from 'react';
import { Keyboard, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBallArt } from '@/components/ball';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { GlideView } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { Sheet, SheetLine, SheetTitle } from '@/components/sheet/sheet';
import { Toast, useToast } from '@/components/toast';
import type { BallId } from '@/domain';
import type { SendResult } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { GROUP_ROUND_COPY, ROUND_NAMING, type GroupRow } from './group-flow';
import { GroupList, useGroupGeometry } from './group-list';
import { useGroupNames } from './use-group-names';

interface GroupRoundScreenProps {
  /** The rows (groupRows): this phone's player first, then the others in group order. */
  rows: readonly GroupRow[];
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  /** × or Back to the round: back to the round's screen. */
  onClose: () => void;
}

/**
 * Your group during the round (YourGroup-Round on All screens; Scr_grp on the App walkthrough):
 * the onboarding Your group as a page over the round, rename only. Your own name and the open
 * seats are fields; a friend who joined on their own phone is locked ("Joined"). ? explains how
 * players are added or taken out (at the front desk). The round goes on underneath; nothing here
 * depends on the turn. See docs/screens/group-in-round.md.
 */
export function GroupRoundScreen({ rows, nameBall, onClose }: GroupRoundScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const art = useBallArt();
  const toast = useToast();
  const geometry = useGroupGeometry();
  const names = useGroupNames({ rows, nameBall, toast, rules: ROUND_NAMING });
  const [help, setHelp] = useState(false);

  const buttonBottom = insets.bottom + theme.layout.buttonBottom;
  const buttonTop = height - buttonBottom - theme.layout.buttonHeight;

  // Closing sends what is still being typed first; if a name does not go through, the page stays
  // and says so (as Join the round does before the round).
  const closing = useRef(false);
  const flush = names.flush;
  const close = useCallback(async () => {
    if (closing.current) return;
    closing.current = true;
    Keyboard.dismiss();
    const ok = await flush();
    if (ok) onClose();
    else closing.current = false;
  }, [flush, onClose]);

  const openHelp = useCallback(() => {
    // The walkthrough puts the keyboard away first (leaving the field sends its name).
    Keyboard.dismiss();
    setHelp(true);
  }, []);
  const closeHelp = useCallback(() => setHelp(false), []);

  return (
    <Screen testID="group-round-screen">
      <ScreenHeader
        left={
          <RoundIconButton
            icon="dismiss"
            label={GROUP_ROUND_COPY.close}
            onPress={() => void close()}
          />
        }
        title={GROUP_ROUND_COPY.header}
        right={<RoundIconButton icon="question" label={GROUP_ROUND_COPY.help} onPress={openHelp} />}
      />

      <GlideView style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <GroupList
          art={art}
          rows={rows}
          names={names}
          visible
          editable
          dir={1}
          landed
          top={headerBottom}
          bottom={buttonTop - theme.layout.listBottom}
          geometry={geometry}
          round
        />

        <Toast
          message={toast.message}
          bottom={buttonBottom + theme.layout.buttonHeight + theme.layout.toastGap}
        />

        <PrimaryButton
          label={GROUP_ROUND_COPY.button}
          onPress={() => void close()}
          testID="group-round-button"
          style={[
            styles.absolute,
            {
              left: theme.layout.screenInset,
              right: theme.layout.screenInset,
              bottom: buttonBottom,
            },
          ]}
        />
      </GlideView>

      <Sheet open={help} onClose={closeHelp} accessibilityLabel={GROUP_ROUND_COPY.helpTitle}>
        <SheetTitle size="large">{GROUP_ROUND_COPY.helpTitle}</SheetTitle>
        <SheetLine>{GROUP_ROUND_COPY.helpBody}</SheetLine>
        <PrimaryButton
          label={GROUP_ROUND_COPY.gotIt}
          onPress={closeHelp}
          style={{ marginTop: theme.spacing.xl }}
        />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
