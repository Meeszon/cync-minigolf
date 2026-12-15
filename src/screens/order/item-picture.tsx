import { memo } from 'react';
import { Image, type ImageSourcePropType, View } from 'react-native';

import { assetUri } from '@/components/asset-uri';
import type { MenuItemId } from '@/order/types';

// Square, the bottle cut off at the bottom edge, as on the board.
const BOTTLES = {
  cola: require('../../../assets/order/cola.png'),
  lemonade: require('../../../assets/order/lemonade.png'),
  icedTea: require('../../../assets/order/icedTea.png'),
  water: require('../../../assets/order/water.png'),
  beer: require('../../../assets/order/beer.png'),
} satisfies Record<string, ImageSourcePropType>;

type Bottle = keyof typeof BOTTLES;

// OPEN: Menu photos
const PHOTO_OF: Record<MenuItemId, Bottle> = {
  cola: 'cola',
  lemonade: 'lemonade',
  icedTea: 'icedTea',
  water: 'water',
  beer: 'beer',
  cappuccino: 'cola',
  draftBeer: 'lemonade',
  whiteWine: 'icedTea',
  redWine: 'water',
  fries: 'beer',
  popcorn: 'cola',
  grilledCheese: 'lemonade',
  hotDog: 'icedTea',
  miniPizza: 'water',
  iceCreamBar: 'beer',
  cookie: 'cola',
  softServe: 'lemonade',
};

// Measured from the alpha: every photo is empty down to 15.8–15.9% of its height.
const EMPTY_ABOVE_BOTTLE = 0.159;

/** Fills the image cache ahead of the first open, so the photos don't pop in. */
export function preloadItemPhotos() {
  for (const photo of Object.values(BOTTLES)) {
    const uri = assetUri(photo);
    if (uri) Image.prefetch(uri).catch(() => undefined);
  }
}

interface ItemPictureProps {
  item: MenuItemId;
  /** The bottle fills this square from its top to its bottom edge. */
  size: number;
}

/** Decorative: the name beside it says what it is. */
export const ItemPicture = memo(function ItemPicture({ item, size }: ItemPictureProps) {
  const photo = size / (1 - EMPTY_ABOVE_BOTTLE);
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Image
        source={BOTTLES[PHOTO_OF[item]]}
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
    </View>
  );
});
