import { create } from 'zustand';

import type { CardEntry } from './types';

interface CardFill {
  formOpen: boolean;
  prefilled: boolean;
  entry: CardEntry | null;
}

export const useCardFill = create<CardFill>()(() => ({
  formOpen: false,
  prefilled: false,
  entry: null,
}));

export function fillCard(entry: CardEntry) {
  useCardFill.setState({ entry });
}
