import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';

import { followLaunchLink } from '@/navigation/launch-link';

// Expo Go on iOS hides a cold-start link from the router; React Native still has it.
export async function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (!initial) return path;
  return followLaunchLink(path, (await Linking.getInitialURL()) ?? null, AsyncStorage);
}
