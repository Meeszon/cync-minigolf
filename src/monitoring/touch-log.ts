import { useEffect } from 'react';
import { Platform, type GestureResponderEvent } from 'react-native';

export const touchLogOn = process.env.EXPO_PUBLIC_DEMO === '1' && Platform.OS !== 'web';

type Values = Record<string, unknown>;

interface Fiber {
  type?: unknown;
  return?: Fiber | null;
  memoizedProps?: Values | null;
  stateNode?: { canonical?: { currentProps?: Values } } | null;
}

interface Measured {
  getBoundingClientRect?: () => { x: number; y: number; width: number; height: number };
  __internalInstanceHandle?: Fiber;
}

const RECTS_AFTER_MS = 1200;
const MAX_NAMES = 14;
const MAX_HOSTS = 8;
const NOISE = /^(Animated|Context|LayoutAnimationConfig|NativeDetector|LeanReanimated|View$|Text$)/;
const PLACES = [
  'PageSwipe',
  'ScoresLayer',
  'HoleDial',
  'SpinTarget',
  'PlayerList',
  'LiveLabel',
  'HoleRail',
  'RoundHeader',
  'ScreenHeader',
  'BottomNav',
  'Sheet',
  'HoleInOneLayer',
  'Toast',
  'OrderLayer',
  'DevTools',
  'Ground',
];

const watched = new Map<string, Measured>();
const refs = new Map<string, (node: unknown) => void>();
const active = new Set<string>();
let phase = '-';
let touches = 0;
let rectsTimer: ReturnType<typeof setTimeout> | null = null;

function safely(run: () => void) {
  if (!touchLogOn) return;
  try {
    run();
  } catch (error) {
    console.log(`LOG failed ${String(error)}`);
  }
}

function shown(value: unknown): string {
  if (typeof value === 'number') return String(Math.round(value * 100) / 100);
  if (typeof value === 'boolean') return value ? '1' : '0';
  return String(value);
}

const pairs = (values: Values) =>
  Object.entries(values)
    .map(([key, value]) => `${key}=${shown(value)}`)
    .join(' ');

function rectOf(node: Measured | undefined): string {
  try {
    const r = node?.getBoundingClientRect?.();
    return r ? [r.x, r.y, r.width, r.height].map(Math.round).join(',') : 'none';
  } catch {
    return 'failed';
  }
}

function nameOf(type: unknown): string | null {
  if (typeof type === 'function') return type.name || null;
  if (typeof type !== 'object' || type === null) return null;
  const wrapped = type as { displayName?: string; type?: unknown; render?: unknown };
  return wrapped.displayName ?? nameOf(wrapped.type ?? wrapped.render);
}

function hostOf(fiber: Fiber): string {
  const props = fiber.stateNode?.canonical?.currentProps ?? fiber.memoizedProps ?? {};
  const marks = [
    props.pointerEvents ? `pe:${String(props.pointerEvents)}` : null,
    props.testID ? `id:${String(props.testID)}` : null,
    props.accessibilityLabel ? `"${String(props.accessibilityLabel).slice(0, 30)}"` : null,
  ].filter(Boolean);
  return marks.length > 0 ? `${String(fiber.type)}[${marks.join(' ')}]` : String(fiber.type);
}

function chainOf(start: Fiber | undefined) {
  const names: string[] = [];
  const hosts: string[] = [];
  const places: string[] = [];
  for (let at: Fiber | null | undefined = start; at; at = at.return) {
    if (typeof at.type === 'string') {
      if (hosts.length < MAX_HOSTS) hosts.push(hostOf(at));
      continue;
    }
    const name = nameOf(at.type);
    if (!name) continue;
    if (PLACES.includes(name)) {
      const page = name === 'PageSwipe' ? `:${shown(at.memoizedProps?.log ?? '?')}` : '';
      places.push(name + page);
    }
    if (names.length < MAX_NAMES && !NOISE.test(name)) names.push(name);
  }
  return { names, hosts, places };
}

function onTouch(event: GestureResponderEvent) {
  safely(() => {
    touches += 1;
    const { pageX, pageY } = event.nativeEvent;
    const target = event.target as unknown as Measured | undefined;
    const legacy = (event as unknown as { _targetInst?: Fiber })._targetInst;
    const known = [...watched].find(([, node]) => node === target)?.[0] ?? '-';
    const { names, hosts, places } = chainOf(target?.__internalInstanceHandle ?? legacy);
    console.log(
      `TOUCH #${touches} ${Math.round(pageX)},${Math.round(pageY)} phase=${phase}` +
        ` hit=${known} in=${places.join('<') || 'none'} rect=${rectOf(target)}` +
        ` | views ${hosts.join(' < ')} | parts ${names.join(' < ')}`,
    );
  });
}

export const touchLogRoot = touchLogOn ? { onTouchStartCapture: onTouch } : {};

export function rectRef(name: string): ((node: unknown) => void) | undefined {
  if (!touchLogOn) return undefined;
  const known = refs.get(name);
  if (known) return known;
  const ref = (node: unknown) => {
    if (node) watched.set(name, node as Measured);
    else watched.delete(name);
  };
  refs.set(name, ref);
  return ref;
}

function logRectsSoon() {
  if (rectsTimer) clearTimeout(rectsTimer);
  rectsTimer = setTimeout(
    () =>
      safely(() => {
        const rects = [...watched].map(([name, node]) => `${name}=${rectOf(node)}`);
        console.log(`STATE rects phase=${phase} (x,y,w,h) ${rects.join(' ')}`);
      }),
    RECTS_AFTER_MS,
  );
}

export function useTouchLogStart() {
  useEffect(() => safely(() => console.log(`LOG v1 ${Platform.OS} ${Platform.Version}`)), []);
}

export function useTouchLogState(values: Values & { phase: string }) {
  const line = pairs(values);
  const now = values.phase;
  useEffect(() => {
    safely(() => {
      phase = now;
      console.log(`STATE ${line}`);
      logRectsSoon();
    });
  }, [line, now]);
  useEffect(
    () => () => {
      phase = '-';
    },
    [],
  );
}

export function useTouchLogValues(name: string, values: Values) {
  const line = pairs(values);
  useEffect(() => safely(() => console.log(`${name} set ${line}`)), [line, name]);
}

export function logGesture(name: string, event: string, values: Values) {
  safely(() => {
    let how = '';
    if (event === 'begin') active.delete(name);
    if (event === 'activate') active.add(name);
    if (event === 'finalize') {
      const was = active.delete(name);
      how = values.canceled ? (was ? ' CANCELLED' : ' FAILED') : ' ENDED';
    }
    console.log(`${name} ${event}${how} #${touches} ${pairs(values)}`);
  });
}
