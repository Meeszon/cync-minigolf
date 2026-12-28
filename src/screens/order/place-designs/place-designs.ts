import type { ComponentType } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { ONE_BOX_TALLER, OneBox } from './one-box';
import { QUIET_LINE_TALLER, QuietLine } from './quiet-line';
import type { StackProps } from './stack-props';
import { TWO_TILES_TALLER, TwoTiles } from './two-tiles';

interface PlaceDesign {
  Stack: ComponentType<StackProps>;
  taller: number;
}

// OPEN: Where Your order is brought
export const placeDesigns: readonly PlaceDesign[] = [
  { Stack: TwoTiles, taller: TWO_TILES_TALLER },
  { Stack: OneBox, taller: ONE_BOX_TALLER },
  { Stack: QuietLine, taller: QUIET_LINE_TALLER },
];

export const designsCanSwitch = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';

const picked = createStore<{ index: number }>()(() => ({ index: 0 }));

export const pickPlaceDesign = (index: number) => picked.setState({ index });

export const usePlaceDesignIndex = () => useStore(picked, (state) => state.index);

export const usePlaceDesign = () => placeDesigns[usePlaceDesignIndex()];
