export function assetUri(asset: number): string | undefined {
  // Metro gives the web an asset object, typed as a number for native.
  const source: unknown = asset;
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && 'uri' in source && typeof source.uri === 'string') {
    return source.uri;
  }
  return undefined;
}
