import type { ReactNode } from 'react';
import type { ViewProps } from 'react-native';
import Animated, {
  LayoutAnimationConfig,
  useReducedMotion,
  type EntryOrExitLayoutType,
} from 'react-native-reanimated';

import { enterFrom } from './enter-from';

export interface EnterViewProps extends ViewProps {
  y: number;
  duration: number;
  delay?: number;
  exiting?: EntryOrExitLayoutType;
}

export function EnterView({ y, duration, delay, ...view }: EnterViewProps) {
  const reduceMotion = useReducedMotion();
  return <Animated.View {...view} entering={enterFrom({ y, duration, delay }, reduceMotion)} />;
}

export function StillAtFirst({ children }: { children: ReactNode }) {
  return <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>;
}
