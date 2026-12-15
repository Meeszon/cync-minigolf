import { AccessibilityInfo } from 'react-native';

/** Has the screen reader say a message. */
export function announce(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}
