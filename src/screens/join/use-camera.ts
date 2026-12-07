import { useCameraPermissions } from 'expo-camera';
import { useEffect, useRef } from 'react';
import { AppState, Linking } from 'react-native';

import type { CameraAccess } from './scan-window';

/**
 * The camera comes on only when asked for (iOS asks the first time) and goes off in the
 * background. Permission is checked again when the app comes back (e.g. from Settings).
 */
export function useCamera(turnOn: () => void, turnOff: () => void) {
  const [permission, request, check] = useCameraPermissions();
  const granted = permission?.granted ?? false;
  const askedInSettings = useRef(false);

  // Allowed in Settings after a tap on the window: that tap asked for the camera.
  useEffect(() => {
    if (!granted || !askedInSettings.current) return;
    askedInSettings.current = false;
    turnOn();
  }, [granted, turnOn]);

  useEffect(() => {
    // Not on 'inactive': iOS's own permission prompt makes the app inactive.
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') turnOff();
      if (next === 'active') void check();
    });
    return () => sub.remove();
  }, [check, turnOff]);

  const access: CameraAccess = !permission
    ? 'unknown'
    : permission.granted
      ? 'granted'
      : permission.canAskAgain
        ? 'ask'
        : 'denied';

  const enable = async () => {
    if (access === 'granted') {
      turnOn();
      return;
    }
    // Said no before: iOS won't ask again, so the same window takes you to Settings.
    if (access === 'denied') {
      askedInSettings.current = true;
      void Linking.openSettings();
      return;
    }
    if ((await request()).granted) turnOn();
  };
  return { access, enable };
}
