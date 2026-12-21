import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';

import { openJoinLink } from './join-link';
import { takeLaunchLink } from './launch-link';

// Expo Go on iOS gives the router no cold-start link; React Native still has it.
export async function openLaunchLink() {
  const code = await takeLaunchLink((await Linking.getInitialURL()) ?? null, AsyncStorage);
  if (code) openJoinLink(code);
}
