import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';

import { useCopy } from '@/copy';
import { PrimaryButton } from '@/components/buttons/primary-button';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { TextButton } from '@/components/buttons/text-button';
import { CodeBoxes } from '@/components/code/code-boxes';
import { Screen } from '@/components/screen/screen';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { useScreenInsets } from '@/components/screen/use-screen-size';
import { HelpSheet, useHelpSheet } from '@/components/sheet/help-sheet';
import { ThemedText } from '@/components/themed-text';
import { VenueBadge } from '@/components/venue-badge';
import { useTheme } from '@/theme/theme-provider';

import { JOIN_LINK_LAYOUT as L, JOIN_LINK_MOTION } from './join-link-layout';
import { typedInAt, useRise, useTypedIn } from './use-join-link-motion';

export interface JoinLinkScreenProps {
  code: string;
  appClipUrl: string;
  onBrowser: () => void;
}

export function JoinLinkScreen({ code, appClipUrl, onBrowser }: JoinLinkScreenProps) {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useScreenInsets();
  const headerBottom = useHeaderBottom();
  const { height } = useWindowDimensions();
  const help = useHelpSheet();
  const typed = useTypedIn(code);
  const at = typedInAt(code);
  const lineStyle = useRise(at);
  const buttonStyle = useRise(at);
  const linkStyle = useRise(at + JOIN_LINK_MOTION.stagger);

  const bottom = insets.bottom + theme.layout.buttonBottom;
  const lift = Math.round((height - headerBottom - bottom) * L.opticalLift);

  return (
    <Screen testID="join-link-screen">
      <ScreenHeader
        left={<VenueBadge />}
        title={copy.join.title}
        right={<RoundIconButton icon="question" label={copy.common.help} onPress={help.show} />}
      />
      <View
        style={[
          styles.body,
          {
            top: headerBottom,
            bottom,
            paddingHorizontal: theme.layout.screenInset,
            paddingBottom: lift,
          },
        ]}
      >
        <View style={styles.centre}>
          <CodeBoxes
            value={typed}
            typing={typed.length < code.length}
            shakeCount={0}
            accepted={false}
            accessibilityLabel={copy.join.code}
            testID="join-link-code"
          />
        </View>
        <Animated.View
          style={[{ marginTop: L.lineTop, paddingHorizontal: L.lineInset }, lineStyle]}
        >
          <ThemedText variant="body" color={theme.colors.textSecondary} style={styles.text}>
            {copy.joinLink.line}
          </ThemedText>
        </Animated.View>
        <Animated.View style={[{ marginTop: L.buttonTop }, buttonStyle]}>
          <PrimaryButton
            label={copy.joinLink.openRound}
            href={appClipUrl}
            testID="join-link-open"
          />
        </Animated.View>
        <Animated.View style={linkStyle}>
          <TextButton
            label={copy.joinLink.browser}
            height={L.textButtonHeight}
            onPress={onBrowser}
            style={{ marginTop: L.textButtonTop }}
            testID="join-link-browser"
          />
        </Animated.View>
      </View>
      <HelpSheet copy={copy.help.joinLink} open={help.open} onClose={help.hide} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    position: 'absolute',
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  centre: {
    alignItems: 'center',
  },
  text: {
    textAlign: 'center',
  },
});
