const CONSOLE_PORT = 8090;

const ADDRESS = /^[\w.-]+:\d{1,5}$/;

// A regex, not URL: React Native's URLSearchParams has no get().
export function consoleFromUrl(url: string | null): string | null {
  const found = url?.match(/[?&]console=([^&#]+)/)?.[1];
  if (!found) return null;
  const address = decodeURIComponent(found);
  return ADDRESS.test(address) ? address : null;
}

export function consoleAddress(from: {
  linked: string | null;
  remembered: string | null;
  metroHost: string | null;
}): string | null {
  if (from.linked) return from.linked;
  if (from.remembered) return from.remembered;
  return from.metroHost ? `${from.metroHost}:${CONSOLE_PORT}` : null;
}
