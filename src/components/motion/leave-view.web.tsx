import { useLayoutEffect, useRef, type ComponentProps, type ComponentRef } from 'react';
import Animated from 'react-native-reanimated';
import { saveSnapshot } from 'react-native-reanimated/lib/module/layoutReanimation/web/componentUtils';

// Reanimated's web plays `exiting` where the view was when it mounted, which is off when its page was still gliding in.
export function LeaveView(props: ComponentProps<typeof Animated.View>) {
  const view = useRef<ComponentRef<typeof Animated.View>>(null);
  useLayoutEffect(() => {
    const element = view.current as unknown as HTMLElement | null;
    return () => {
      if (element) saveSnapshot(element);
    };
  }, []);
  return <Animated.View {...props} ref={view} />;
}
