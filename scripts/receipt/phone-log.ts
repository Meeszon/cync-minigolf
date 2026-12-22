type Entry = { at: number; level: string; text: string };

const pad = (n: number) => String(n).padStart(2, '0');

const logLine = ({ at, level, text }: Entry) =>
  `+${at}ms ${level} ${text.replace(/\r?\n/g, '\n    ')}`;

export function connectedLine(now: Date): string {
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return `===== phone connected ${date} ${time} =====`;
}

export function logLines(message: string): string[] | null {
  try {
    const parsed = JSON.parse(message) as { type?: unknown; entries?: unknown };
    if (parsed?.type !== 'log' || !Array.isArray(parsed.entries)) return null;
    return parsed.entries
      .filter(
        (entry): entry is Entry =>
          typeof entry?.at === 'number' &&
          typeof entry?.level === 'string' &&
          typeof entry?.text === 'string',
      )
      .map(logLine);
  } catch {
    return null;
  }
}
