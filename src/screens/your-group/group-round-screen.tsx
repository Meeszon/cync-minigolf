import { useCallback, useRef } from 'react';
import { Keyboard, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBallArt } from '@/components/ball';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { useGroupGeometry } from '@/components/group/group-geometry';
import { GroupList } from '@/components/group/group-list';
import { ROUND_NAMING, type GroupRow } from '@/components/group/group-rows';
import { useGroupNames } from '@/components/group/use-group-names';
import { GlideView } from '@/components/motion';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { Toast, useToast } from '@/components/toast';
import type { BallId } from '@/domain';
import type { SendResult } from '@/round';
import { useTheme } from '@/theme/theme-provider';

import { HELP_COPY } from '../help-copy';
import { GROUP_MESSAGES, GROUP_ROUND_COPY, GROUP_ROUND_LIST_COPY } from '../group-copy';

export interface GroupRoundScreenProps {
  /** This phone's player first, then the others in group order. */
  rows: readonly GroupRow[];
  nameBall: (ball: BallId, name: string) => Promise<SendResult>;
  onClose: () => void;
}

/** Your group during the round: rename only, as a page over the round, which goes on underneath. */
export function GroupRoundScreen({ rows, nameBall, onClose }: GroupRoundScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const art = useBallArt();
  const toast = useToast();
  const geometry = useGroupGeometry();
  const names = useGroupNames({
    rows,
    nameBall,
    toast,
    rules: ROUND_NAMING,
    unreachable: GROUP_MESSAGES.unreachable,
  });
  const help = useHelpSheet();

  const buttonBottom = insets.bottom + theme.layout.buttonBottom;
  const buttonTop = height - buttonBottom - theme.layout.buttonHeight;

  // Closing sends what is still being typed first; if a name doesn't go through, the page stays.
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
        right={
          <RoundIconButton icon="question" label={GROUP_ROUND_COPY.help} onPress={help.show} />
        }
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
          copy={GROUP_ROUND_LIST_COPY}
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

      <HelpSheet copy={HELP_COPY.groupInRound} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  absolute: {
    position: 'absolute',
  },
});
