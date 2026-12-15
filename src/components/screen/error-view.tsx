import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/theme-provider';

import { PrimaryButton } from '../buttons/primary-button';
import { Screen } from './screen';
import { TitleBlock } from './title-block';

interface ErrorViewProps {
  title: string;
  line: string;
  retryLabel: string;
  onRetry: () => void;
}

/** A calm stop on the ground when a screen fails, with one way on. */
export function ErrorView({ title, line, retryLabel, onRetry }: ErrorViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const inset = theme.layout.screenInset;
  return (
    <Screen>
      <View style={[styles.message, { left: inset, right: inset }]}>
        <TitleBlock title={title} line={line} titleVariant="titleSmall" />
      </View>
      <PrimaryButton
        label={retryLabel}
        onPress={onRetry}
        style={[
          styles.button,
          { left: inset, right: inset, bottom: insets.bottom + theme.layout.buttonBottom },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  button: {
    position: 'absolute',
  },
});
