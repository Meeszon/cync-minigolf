import { rm } from 'node:fs/promises';

import { sweepDir, sweepSizes, sweepsEveryScreen, sweepVenues } from './sweep-options';

export default async function clearOutput() {
  if (!sweepsEveryScreen()) return;
  for (const { name } of sweepSizes()) {
    for (const { venue } of sweepVenues()) {
      await rm(sweepDir(name, venue), { recursive: true, force: true });
    }
  }
}
