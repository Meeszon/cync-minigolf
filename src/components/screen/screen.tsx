import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Ground } from '../ground';

interface ScreenProps {
  children: ReactNode;
  testID?: string;
}

/**
 * Every screen's base: the venue's ground filling the screen, with the content over it. Content
 * places itself against the safe area (useSafeAreaInsets), as the artboards measure from the
 * screen's edges.
 */
export function Screen({ children, testID }: ScreenProps) {
  return (
    <View style={styles.screen} testID={testID}>
      <Ground />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
