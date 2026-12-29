import { PermissionStatus, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { t } from '@/copy';

import { announce } from '../announce';
import type { CameraAccess } from './scan-window';

export function useCamera(turnOn: () => void, turnOff: () => void) {
  const [permission, request, check] = useCameraPermissions();
  const granted = permission?.granted ?? false;
  const askedInSettings = useRef(false);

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

  // expo-camera's web version always says it can ask again.
  const isBlocked = (status: PermissionStatus | undefined) =>
    Platform.OS === 'web' && status === PermissionStatus.DENIED;

  const access: CameraAccess = !permission
    ? 'unknown'
    : permission.granted
      ? 'granted'
      : isBlocked(permission.status)
        ? 'blocked'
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
    const answer = await request();
    if (answer.granted) turnOn();
    else if (isBlocked(answer.status)) announce(t().camera.blocked);
  };
  return { access, enable };
}
