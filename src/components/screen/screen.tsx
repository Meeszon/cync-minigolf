import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Ground } from '../ground';

interface ScreenProps {
  children: ReactNode;
  testID?: string;
}

/** Content places itself against the safe area, as the artboards measure from the screen's edges. */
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
