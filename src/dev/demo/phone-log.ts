export const LOG_LEVELS = ['log', 'info', 'warn', 'error'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

export type LogEntry = { at: number; level: LogLevel; text: string };

const MAX_TEXT = 4000;

function formatValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value instanceof Error) {
    const head = `${value.name}: ${value.message}`;
    if (!value.stack) return head;
    return value.stack.startsWith(head) ? value.stack : `${head}\n${value.stack}`;
  }
  if (value === undefined || typeof value === 'function' || typeof value === 'symbol')
    return String(value);
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

export function logEntry(level: LogLevel, values: readonly unknown[], at: number): LogEntry {
  const text = values.map(formatValue).join(' ');
  return { at, level, text: text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT)}…` : text };
}

export function createLogBuffer(max: number) {
  let entries: LogEntry[] = [];
  return {
    push(entry: LogEntry) {
      entries.push(entry);
      if (entries.length > max) entries.shift();
    },
    take(): LogEntry[] {
      const taken = entries;
      entries = [];
      return taken;
    },
  };
}
