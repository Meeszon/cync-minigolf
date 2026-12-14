import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { useHeaderBottom } from '@/components/screen/screen-header';
import { SEGMENTS } from '@/components/segmented-tabs';
import type { MenuCategoryId } from '@/order/types';

import { backToTabs, fadeStrength, tabsAt } from './menu-scroll';
import { menuLayout } from './order-menu-layout';
import { TICKET_ROOM } from './use-ticket-motion';

/** The list that is leaving, lifted by what a switch scrolled back, so it goes from where it was. */
export interface Lift {
  id: MenuCategoryId | null;
  by: number;
}

/** One scroll for the whole menu; the tabs ride it up to just under the header and stick there. */
export function useMenuScroll(couponOpen: SharedValue<number>) {
  const headerBottom = useHeaderBottom();
  const window = useWindowDimensions();
  const { belowHeader, status, segments, sticky } = menuLayout;
  const contentTop = headerBottom + belowHeader;
  const stuck = headerBottom + sticky.aboveTabs;

  const ref = useAnimatedRef<Animated.ScrollView>();
  const y = useSharedValue(0);
  const statusHeight = useSharedValue<number>(status.height);
  const lift = useSharedValue<Lift>({ id: null, by: 0 });

  const restTop = useDerivedValue(
    () => contentTop + statusHeight.get() + TICKET_ROOM * couponOpen.get() + segments.above,
  );
  // One value for the tabs and the mask's cut round them, so the two never disagree.
  const tabsTop = useDerivedValue(() => tabsAt(y.get(), restTop.get(), stuck));
  const strength = useDerivedValue(() => fadeStrength(y.get(), sticky.grows));

  const onScroll = useAnimatedScrollHandler((event) => {
    y.set(event.contentOffset.y);
  });
  const tabsStyle = useAnimatedStyle(() => ({ transform: [{ translateY: tabsTop.get() }] }));

  const onStatusLayout = (event: LayoutChangeEvent) => {
    statusHeight.set(event.nativeEvent.layout.height);
  };

  // Before the switch renders: the leaving list is lifted in the same frame as the scroll goes back.
  const leave = (from: MenuCategoryId) => {
    scheduleOnUI(() => {
      'worklet';
      const travel = restTop.get() - stuck;
      const by = backToTabs(y.get(), travel);
      lift.set({ id: from, by });
      if (by === 0) return;
      scrollTo(ref, 0, travel, false);
      y.set(travel);
    });
  };

  return {
    ref,
    onScroll,
    scrollY: y,
    contentTop,
    /** The lists fill the screen under the stuck tabs, so a short one still scrolls them there. */
    listsMinHeight: window.height - stuck - SEGMENTS.height,
    /** In the content. */
    tabsTop,
    tabsStyle,
    strength,
    lift,
    onStatusLayout,
    leave,
  };
}
