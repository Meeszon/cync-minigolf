import type { ComponentType } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { MARKED_TILES_TALLER, MarkedTiles } from './marked-tiles';
import { OPEN_WORDS_TALLER, OpenWords } from './open-words';
import { SPLIT_BAR_TALLER, SplitBar } from './split-bar';
import type { StackProps } from './stack-props';

interface PlaceDesign {
  Stack: ComponentType<StackProps>;
  taller: number;
}

// OPEN: Where Your order is brought
export const placeDesigns: readonly PlaceDesign[] = [
  { Stack: MarkedTiles, taller: MARKED_TILES_TALLER },
  { Stack: SplitBar, taller: SPLIT_BAR_TALLER },
  { Stack: OpenWords, taller: OPEN_WORDS_TALLER },
];

export const designsCanSwitch = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';

const picked = createStore<{ index: number }>()(() => ({ index: 0 }));

export const pickPlaceDesign = (index: number) => picked.setState({ index });

export const usePlaceDesignIndex = () => useStore(picked, (state) => state.index);

export const usePlaceDesign = () => placeDesigns[usePlaceDesignIndex()];
