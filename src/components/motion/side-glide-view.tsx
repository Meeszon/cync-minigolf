import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useSideGlide, type Place } from './use-side-glide';

interface SideGlideViewProps {
  place: Place;
  k?: number;
  inDelay?: number;
  hidden?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: ReactNode;
}

/** Away, it takes no touches and VoiceOver skips it. */
export function SideGlideView({
  place,
  k,
  inDelay,
  hidden,
  style,
  testID,
  children,
}: SideGlideViewProps) {
  const glide = useSideGlide(place, { k, inDelay, hidden });
  const shown = place === 0;
  return (
    <Animated.View
      testID={testID}
      pointerEvents={shown ? 'box-none' : 'none'}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[style, glide]}
    >
      {children}
    </Animated.View>
  );
}
