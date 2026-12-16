import { memo } from 'react';
import { Image, type ImageSourcePropType, View } from 'react-native';

import { assetUri } from '@/components/asset-uri';

const BOTTLES = {
  cola: require('../../../assets/order/cola.png'),
  lemonade: require('../../../assets/order/lemonade.png'),
  icedTea: require('../../../assets/order/icedTea.png'),
  water: require('../../../assets/order/water.png'),
  beer: require('../../../assets/order/beer.png'),
} satisfies Record<string, ImageSourcePropType>;

const isBottle = (picture: string): picture is keyof typeof BOTTLES => picture in BOTTLES;

const EMPTY_ABOVE_BOTTLE = 0.159;

export function preloadItemPhotos() {
  for (const photo of Object.values(BOTTLES)) {
    const uri = assetUri(photo);
    if (uri) Image.prefetch(uri).catch(() => undefined);
  }
}

interface ItemPictureProps {
  picture: string;
  size: number;
}

export const ItemPicture = memo(function ItemPicture({ picture, size }: ItemPictureProps) {
  const photo = size / (1 - EMPTY_ABOVE_BOTTLE);
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      {isBottle(picture) ? (
        <Image
          source={BOTTLES[picture]}
          style={{
            position: 'absolute',
            bottom: 0,
            left: (size - photo) / 2,
            width: photo,
            height: photo,
          }}
          fadeDuration={0}
          accessible={false}
        />
      ) : null}
    </View>
  );
});
