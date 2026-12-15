import 'react-native-gesture-handler/jestSetup';

jest.mock('react-native-keyboard-controller', () =>
  jest.requireActual('react-native-keyboard-controller/jest'),
);

// Gesture Handler binds to the worklet UI runtime on import, which Jest does not have.
jest.mock('react-native-gesture-handler/src/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => undefined,
}));
jest.mock(
  'react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings',
  () => ({
    installUIRuntimeBindings: () => undefined,
  }),
);

jest.mock('expo-router', () => jest.requireActual('./expo-router'));

// Reanimated sets requestAnimationFrame to a 0 ms timer, which fake timers run every 1 ms: frames
// 16 ms apart instead, as on a phone.
const frame = (callback: (time: number) => void) =>
  setTimeout(() => callback(performance.now()), 16);
Object.defineProperty(globalThis, 'requestAnimationFrame', {
  configurable: true,
  get: () => frame,
  set: () => undefined,
});
