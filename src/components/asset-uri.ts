import { Image } from 'react-native';

export function assetUri(asset: number): string | undefined {
  return Image.resolveAssetSource(asset)?.uri;
}
