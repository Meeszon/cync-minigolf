import { Image } from 'react-native';

/** Where a bundled asset (`require('…png')`, a font) is served from. */
export function assetUri(asset: number): string | undefined {
  return Image.resolveAssetSource(asset)?.uri;
}
