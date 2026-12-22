import { appendFileSync, existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { connectedLine, logLines } from './phone-log.ts';

export function openPhoneLog(dir) {
  const file = join(dir, 'phone.log');
  mkdirSync(dir, { recursive: true });
  if (existsSync(file)) renameSync(file, join(dir, 'phone.prev.log'));
  writeFileSync(file, '');
  const append = (lines) => appendFileSync(file, lines.map((line) => `${line}\n`).join(''));
  return {
    connected: () => append([connectedLine(new Date())]),
    heard(message) {
      const lines = logLines(message);
      if (lines) append(lines);
      return lines !== null;
    },
  };
}
