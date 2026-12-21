import type { KeyValueStorage } from '@/round/storage';

const FOLLOWED_KEY = 'launchLink.followed';

function launchJoinCode(launchUrl: string): string | null {
  return launchUrl.match(/^exps?:\/\/[^/]+\/--\/j\/(\d{4})(?:[?#]|$)/)?.[1] ?? null;
}

export async function takeLaunchLink(
  launchUrl: string | null,
  storage: KeyValueStorage,
): Promise<string | null> {
  const code = launchUrl ? launchJoinCode(launchUrl) : null;
  if (!code) return null;
  // A JS reload reports the same launch URL again; following it twice would reopen an old round.
  if ((await storage.getItem(FOLLOWED_KEY)) === launchUrl) return null;
  await storage.setItem(FOLLOWED_KEY, launchUrl!);
  return code;
}
