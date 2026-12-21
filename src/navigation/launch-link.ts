import type { KeyValueStorage } from '@/round/storage';

const FOLLOWED_KEY = 'launchLink.followed';

const isRoot = (path: string) => path === '' || path === '/';

export function launchLinkPath(launchUrl: string | null): string | null {
  const path = launchUrl?.match(/^exps?:\/\/[^/]+\/--\/(.+)$/)?.[1];
  return path ? `/${path}` : null;
}

export async function followLaunchLink(
  path: string,
  launchUrl: string | null,
  storage: KeyValueStorage,
): Promise<string> {
  const launchPath = launchLinkPath(launchUrl);
  if (!isRoot(path) || !launchUrl || !launchPath) return path;
  // A JS reload reports the same launch URL again; following it twice would reopen an old round.
  if ((await storage.getItem(FOLLOWED_KEY)) === launchUrl) return path;
  await storage.setItem(FOLLOWED_KEY, launchUrl);
  return launchPath;
}
