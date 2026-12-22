import { Platform } from 'react-native';

import { createLogBuffer, LOG_LEVELS, logEntry, type LogEntry, type LogLevel } from './phone-log';

const KEPT = 500;

type RejectionTracker = {
  enablePromiseRejectionTracker?: (options: {
    allRejections: boolean;
    onUnhandled: (id: number, rejection: unknown) => void;
  }) => void;
};

const buffer = createLogBuffer(KEPT);
const startedAt = Date.now();
let onEntry: (() => void) | null = null;
let busy = false;

function quietly(run: () => void) {
  const was = busy;
  busy = true;
  try {
    run();
  } finally {
    busy = was;
  }
}

function record(level: LogLevel, values: readonly unknown[]) {
  if (busy) return;
  quietly(() => {
    buffer.push(logEntry(level, values, Date.now() - startedAt));
    onEntry?.();
  });
}

function captureConsole() {
  for (const level of LOG_LEVELS) {
    const original = console[level];
    console[level] = (...values: unknown[]) => {
      record(level, values);
      original.apply(console, values);
    };
  }

  const previous = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    record('error', [isFatal ? 'Uncaught (fatal):' : 'Uncaught:', error]);
    quietly(() => previous(error, isFatal));
  });

  const hermes = (globalThis as { HermesInternal?: RejectionTracker }).HermesInternal;
  hermes?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (_id, rejection) => {
      record('error', ['Unhandled promise rejection:', rejection]);
      quietly(() =>
        previous(rejection instanceof Error ? rejection : new Error(String(rejection)), false),
      );
    },
  });
}

export function takePhoneLogs(): LogEntry[] {
  return buffer.take();
}

export function onPhoneLog(listener: () => void): () => void {
  onEntry = listener;
  return () => {
    if (onEntry === listener) onEntry = null;
  };
}

if (process.env.EXPO_PUBLIC_DEMO === '1' && Platform.OS !== 'web') captureConsole();
