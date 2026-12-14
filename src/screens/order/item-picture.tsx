import { memo, type ReactNode } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { MenuItemId } from '@/order/types';

import { Dots, Pint, Shine, Standing, Tub, WineGlass } from './item-shapes';

// Square, the bottle cut off at the bottom edge, as on the board.
const PHOTOS: Partial<Record<MenuItemId, ImageSourcePropType>> = {
  cola: require('../../../assets/order/cola.png'),
  lemonade: require('../../../assets/order/lemonade.png'),
  icedTea: require('../../../assets/order/icedTea.png'),
  water: require('../../../assets/order/water.png'),
  beer: require('../../../assets/order/beer.png'),
};

/** Fills the image cache ahead of the first open, so the photos don't pop in. */
export function preloadItemPhotos() {
  for (const photo of Object.values(PHOTOS)) {
    const uri = Image.resolveAssetSource(photo)?.uri;
    if (uri) Image.prefetch(uri).catch(() => undefined);
  }
}

// OPEN: Menu photos
const DRAWINGS: Partial<Record<MenuItemId, ReactNode>> = {
  draftBeer: <Pint color="#F5B331" foam="#FFF8E7" />,
  whiteWine: <WineGlass color="#F3DE8A" />,
  redWine: <WineGlass color="#B4274A" />,
  cappuccino: (
    <Standing width={62}>
      <Ellipse cx={47} cy={87} rx={38} ry={6} fill="#DDE5E5" />
      <Path
        d="M72 50h6a10 10 0 0 1 0 20h-9"
        stroke="#FFFFFF"
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <Path d="M18 42h58c0 26-9 43-29 43S18 68 18 42Z" fill="#FFFFFF" />
      <Path d="M66 42h10c0 26-9 43-29 43 13-6 19-21 19-43Z" fill="rgba(0,0,0,0.1)" />
      <Ellipse cx={47} cy={42} rx={29} ry={9} fill="#F1F4F4" />
      <Ellipse cx={47} cy={42.5} rx={25} ry={6.5} fill="#B9743F" />
      <Path d="M47 47c-9-3-12-5-8-7 3-1 7 0 8 1 1-1 5-2 8-1 4 2 1 4-8 7Z" fill="#FFF3DF" />
      <Path
        d="M38 27q-5-5 0-10t0-10M55 27q-5-5 0-10t0-10"
        stroke="rgba(255,255,255,0.4)"
        strokeWidth={3.5}
        strokeLinecap="round"
        fill="none"
      />
    </Standing>
  ),
  fries: (
    <Tub color="#E8483F" stripe="#F46A5F">
      <Path
        d="M31 52V24M39 52V13M48 52V19M57 52V10M66 52V22"
        stroke="#FFD05A"
        strokeWidth={7.5}
        strokeLinecap="square"
      />
      <Path
        d="M35 54l-7-24M44 54V28M53 54l2-26M62 54l9-23"
        stroke="#F2B234"
        strokeWidth={7}
        strokeLinecap="square"
      />
    </Tub>
  ),
  popcorn: (
    <Tub color="#FFFFFF" stripe="#E8483F">
      <Dots
        at={[
          [33, 33],
          [50, 24],
          [66, 32],
          [42, 20],
          [59, 19],
        ]}
        r={9.5}
        fill="#F7D679"
      />
      <Dots
        at={[
          [28, 42],
          [41, 35],
          [56, 35],
          [71, 42],
          [49, 43],
          [63, 43],
          [36, 44],
        ]}
        r={8.5}
        fill="#FFEDB5"
      />
      <Dots
        at={[
          [39, 33],
          [54, 32],
          [68, 40],
          [27, 40],
          [49, 20],
        ]}
        r={2.8}
        fill="#FFFFFF"
      />
    </Tub>
  ),
  grilledCheese: (
    <Standing width={74}>
      <Path d="M12 78 47 24q4-6 8 0l35 54q4 8-5 8H17q-9 0-5-8Z" fill="#B8702F" />
      <Path d="M15 72 47 22q4-6 8 0l32 50q3 6-4 6H19q-7 0-4-6Z" fill="#F0B45F" />
      <Path d="M24 69 48 32q3-4 6 0l24 37q2 4-3 4H27q-5 0-3-4Z" fill="#F8CB83" />
      <Path
        d="M10 79h81q1 4-3 4h-9v5q0 4-4 4t-4-4v-5H42v2q0 3-3 3t-3-3v-2H14q-5 0-4-4Z"
        fill="#FFC72E"
      />
      <Path d="M41 64l14-21M53 66l11-16" stroke="#C77F38" strokeWidth={4} strokeLinecap="round" />
      <Shine d="M26 61l17-26" />
    </Standing>
  ),
  hotDog: (
    <Standing width={80}>
      <Rect x={10} y={46} width={80} height={34} rx={17} fill="#D98F45" />
      <Rect x={4} y={43} width={92} height={22} rx={11} fill="#C9492F" />
      <Path d="M12 62h76q4 0 3 6-3 23-24 23H33Q12 91 9 68q-1-6 3-6Z" fill="#F2B768" />
      <Path
        d="M16 53q6-8 11.5 0t11.5 0 11.5 0 11.5 0 11.5 0 11.5 0"
        stroke="#FFD23F"
        strokeWidth={4.5}
        strokeLinecap="round"
        fill="none"
      />
      <Shine d="M19 71q3 10 13 12" />
    </Standing>
  ),
  miniPizza: (
    <Standing width={70}>
      <Circle cx={50} cy={51} r={41} fill="#D98F45" />
      <Circle cx={50} cy={50} r={39} fill="#F0B45F" />
      <Circle cx={50} cy={50} r={31.5} fill="#E2502F" />
      <Circle cx={50} cy={50} r={28.5} fill="#FFD77A" />
      <Dots
        at={[
          [38, 38],
          [63, 42],
          [44, 63],
          [65, 63],
        ]}
        r={7}
        fill="#FFF8E7"
      />
      <Dots
        at={[
          [51, 48],
          [33, 53],
          [52, 30],
          [56, 72],
        ]}
        r={4.5}
        fill="#E2502F"
      />
      <Path
        d="M46 41q-1-8 7-9 1 8-7 9ZM58 56q7-5 12 1-7 5-12-1ZM36 63q-8 1-9-6 8-1 9 6Z"
        fill="#3F9B4F"
      />
      <Shine d="M15.5 45q4-19 21-27" />
    </Standing>
  ),
  iceCreamBar: (
    <Standing width={22}>
      <Rect x={45} y={64} width={10} height={28} rx={5} fill="#EFC98D" />
      <Path d="M28 31a22 22 0 0 1 44 0v36q0 6-6 6H34q-6 0-6-6Z" fill="#FFF3DF" />
      <Path d="M28 31a22 22 0 0 1 44 0v29q-4 5-8 0t-8 1-8 0-8-1-12 1Z" fill="#8A4B2D" />
      <Path d="M63 14q9 6 9 17v29q-3 4-6 1.5V31q0-10-3-17Z" fill="rgba(0,0,0,0.14)" />
      <Dots
        at={[
          [46, 24],
          [57, 33],
          [45, 42],
          [57, 50],
        ]}
        r={2}
        fill="#E9B872"
      />
      <Shine d="M36 50V31q0-7 5-11" />
    </Standing>
  ),
  cookie: (
    <Standing width={66}>
      <Circle cx={50} cy={52} r={40} fill="#B8702F" />
      <Circle cx={50} cy={50} r={39} fill="#E3A55B" />
      <Dots
        at={[
          [36, 34],
          [58, 28],
          [71, 46],
          [49, 49],
          [31, 57],
          [62, 66],
          [44, 73],
        ]}
        r={5.5}
        fill="#6B3721"
      />
      <Dots
        at={[
          [48, 37],
          [63, 52],
          [76, 61],
          [38, 45],
          [52, 62],
          [28, 43],
        ]}
        r={1.8}
        fill="#B8702F"
      />
      <Shine d="M17.5 44q4-17 18-25" />
    </Standing>
  ),
  softServe: (
    <Standing width={16}>
      <Path d="M32 52h36L52.5 90q-2.5 4-5 0Z" fill="#E3A04C" />
      <Path
        d="M39 56l17 25M50 56l10 14M61 56 44 81M50 56 40 70"
        stroke="#B8702F"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Rect x={28} y={46} width={44} height={11} rx={4} fill="#F0B45F" />
      <Path d="M53 6q10 7 4 13H41q1-7 12-13Z" fill="#FFFFFF" />
      <Rect x={34} y={15} width={32} height={13} rx={6.5} fill="#FFF8E7" />
      <Rect x={29} y={25} width={42} height={13} rx={6.5} fill="#FFFFFF" />
      <Rect x={25} y={35} width={50} height={14} rx={7} fill="#FFF3DF" />
      <Path
        d="M38 26.5q14 3 25-1M34 36.5q18 3 33-1"
        stroke="#E8D6B4"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </Standing>
  ),
};

interface ItemPictureProps {
  item: MenuItemId;
  size: number;
}

/** Decorative: the name beside it says what it is. */
export const ItemPicture = memo(function ItemPicture({ item, size }: ItemPictureProps) {
  const photo = PHOTOS[item];
  if (photo) {
    return (
      <Image
        source={photo}
        style={{ width: size, height: size }}
        resizeMode="contain"
        fadeDuration={0}
        accessible={false}
      />
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false} pointerEvents="none">
      {DRAWINGS[item]}
    </Svg>
  );
});
