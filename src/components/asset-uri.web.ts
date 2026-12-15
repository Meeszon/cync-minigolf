/** Where a bundled asset (`require('…png')`, a font) is served from. */
export function assetUri(asset: number): string | undefined {
  // On web Metro turns an asset into `{ uri, width, height }`, typed as a number for native.
  const source: unknown = asset;
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && 'uri' in source && typeof source.uri === 'string') {
    return source.uri;
  }
  return undefined;
}
