import { create } from 'zustand';

import type { CardEntry } from './types';

interface CardFill {
  formOpen: boolean;
  entry: CardEntry | null;
}

export const useCardFill = create<CardFill>()(() => ({ formOpen: false, entry: null }));

export function fillCard(entry: CardEntry) {
  useCardFill.setState({ entry });
}
