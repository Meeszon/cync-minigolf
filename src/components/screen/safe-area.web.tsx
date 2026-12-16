import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

/** expo-router gives the web zero insets; with `viewport-fit=cover` iOS Safari has a notch and home bar. */
export function SafeArea({ children }: { children: ReactNode }) {
  return <SafeAreaProvider style={styles.root}>{children}</SafeAreaProvider>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
