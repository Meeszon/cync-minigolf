import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCopy } from '@/copy';
import { RoundIconButton } from '@/components/buttons/round-icon-button';
import { haptics } from '@/components/motion';
import { LoadingView } from '@/components/screen/loading-view';
import { ScreenHeader, useHeaderBottom } from '@/components/screen/screen-header';
import { VenueBadge } from '@/components/venue-badge';
import { useLoadedVenue } from '@/theme/fonts/use-loaded-venue';
import { ThemeProvider, useTheme } from '@/theme/theme-provider';
import { withCourse } from '@/venue/course';
import type { CourseId } from '@/venue/types';
import { venues } from '@/venue/venues';

import { courseRows, protoCopy, type Anchor, type Origin, type VariantProps } from './courses';
import { ProtoPicker } from './proto-picker';
import { StatsStandIn } from './stats-stand-in';
import { InlineTitle } from './variant-inline';
import { IslandsVariant } from './variant-islands';
import { MenuVariant } from './variant-menu';
import { SheetVariant } from './variant-sheet';

interface Variant {
  name: string;
  /** Opens over the screen; none: the header's title is the picker. */
  Overlay?: ComponentType<VariantProps>;
  /** Takes the bottom of the screen while open: the chrome moves up out of its way. */
  bottom?: boolean;
}

const VARIANTS: readonly Variant[] = [
  { name: 'Sheet', Overlay: SheetVariant, bottom: true },
  { name: 'Menu', Overlay: MenuVariant },
  { name: 'Islands', Overlay: IslandsVariant },
  { name: 'Inline' },
];

// The phone it is judged on (iPhone 13 mini), so a desktop browser shows the same header.
const WEB_INSETS = { top: 50, bottom: 34, left: 0, right: 0 };

/** PAR's Course stats with four course pickers to flip between. */
export function CoursePickerPrototype() {
  const loaded = useLoadedVenue('par');
  const venue = useMemo(() => (loaded ? withCourse(loaded, 'fern') : null), [loaded]);
  const insets = useSafeAreaInsets();
  const web = Platform.OS === 'web' && insets.top === 0;
  if (!venue) {
    return (
      <ThemeProvider venue={venues.par}>
        <LoadingView />
      </ThemeProvider>
    );
  }
  const harness = (
    <ThemeProvider venue={venue}>
      <Harness />
    </ThemeProvider>
  );
  if (!web) return harness;
  return (
    <SafeAreaInsetsContext.Provider value={WEB_INSETS}>{harness}</SafeAreaInsetsContext.Provider>
  );
}

function Harness() {
  const copy = useCopy();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const headerBottom = useHeaderBottom();
  const params = useLocalSearchParams<{ v?: string }>();
  const requested = Number(params.v);
  const [active, setActive] = useState(
    requested >= 1 && requested <= VARIANTS.length ? requested - 1 : 0,
  );
  const [mount, setMount] = useState(0);
  const courses = useMemo(() => courseRows(theme.venue), [theme.venue]);
  const [course, setCourse] = useState<CourseId>(courses[0].id);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<Anchor>({
    origin: 'title',
    x: width / 2,
    bottom: headerBottom,
  });

  const variant = VARIANTS[active];
  const inset = theme.layout.screenInset;

  const openFrom = useCallback(
    (origin: Origin) => {
      const x = origin === 'title' ? width / 2 : inset + theme.layout.iconButtonSize / 2;
      setAnchor({ origin, x, bottom: headerBottom });
      setOpen(true);
    },
    [headerBottom, inset, theme.layout.iconButtonSize, width],
  );
  const onClose = useCallback(() => setOpen(false), []);
  const onPick = useCallback(
    (next: CourseId) => {
      setOpen(false);
      if (next === course) return;
      setCourse(next);
      haptics.tick();
    },
    [course],
  );

  const pick = useCallback((i: number) => {
    if (i < 0 || i >= VARIANTS.length) return;
    setActive(i);
    setOpen(false);
    setMount((m) => m + 1);
    router.setParams({ v: String(i + 1) });
  }, []);
  const replay = useCallback(() => {
    setOpen(false);
    setMount((m) => m + 1);
    setTimeout(() => openFrom('title'), 60);
  }, [openFrom]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable))
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= VARIANTS.length) pick(n - 1);
      else if (e.key === 'ArrowRight') pick((active + 1) % VARIANTS.length);
      else if (e.key === 'ArrowLeft') pick((active - 1 + VARIANTS.length) % VARIANTS.length);
      else if (e.key === 'r' || e.key === 'R') replay();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, pick, replay]);

  const current = courses.find((c) => c.id === course) ?? courses[0];
  const badge = (
    <VenueBadge onPress={() => openFrom('badge')} label={protoCopy.changeCourseShort} />
  );
  const help = (onHelp: () => void) => (
    <RoundIconButton icon="question" label={copy.common.help} onPress={onHelp} />
  );

  const header = (onHelp: () => void) =>
    variant.Overlay ? (
      <ScreenHeader
        left={badge}
        title={current.name}
        chevron
        open={open}
        onTitlePress={() => openFrom('title')}
        titleAccessibilityLabel={protoCopy.changeCourse(current.name)}
        right={help(onHelp)}
      />
    ) : (
      <>
        {open ? (
          <View
            style={[StyleSheet.absoluteFill, styles.catch]}
            onStartShouldSetResponder={() => true}
            onResponderRelease={onClose}
            accessibilityRole="button"
            accessibilityLabel={copy.common.close}
          />
        ) : null}
        <View
          style={[
            styles.header,
            {
              top: insets.top + theme.layout.headerOffset,
              left: inset,
              right: inset,
              height: theme.layout.iconButtonSize,
            },
          ]}
        >
          {badge}
          <InlineTitle
            key={mount}
            open={open}
            courses={courses}
            current={course}
            onOpen={() => openFrom('title')}
            onPick={onPick}
          />
          {help(onHelp)}
        </View>
      </>
    );

  const Overlay = variant.Overlay;
  const top = variant.bottom && open;

  return (
    <View style={styles.root}>
      <StatsStandIn course={course} header={header}>
        {Overlay ? (
          <View style={[StyleSheet.absoluteFill, styles.layer]} pointerEvents="box-none">
            <Overlay
              key={mount}
              open={open}
              anchor={anchor}
              courses={courses}
              current={course}
              onPick={onPick}
              onClose={onClose}
            />
          </View>
        ) : null}
      </StatsStandIn>
      <ProtoPicker
        names={VARIANTS.map((v) => v.name)}
        active={active}
        onPick={pick}
        onReplay={replay}
        position={top ? 'top' : 'bottom'}
        offset={
          top
            ? insets.top + theme.layout.headerOffset + (theme.layout.iconButtonSize - 36) / 2
            : insets.bottom + 8
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    position: 'absolute',
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 0,
  },
  catch: {
    zIndex: 2,
  },
  layer: {
    zIndex: 4,
  },
});
