export function metroHost(): string | null {
  return typeof location === 'undefined' ? null : location.hostname || null;
}
