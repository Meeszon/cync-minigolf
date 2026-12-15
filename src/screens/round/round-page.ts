import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface RoundPageState {
  /** Scores shows instead of the hole. */
  scores: boolean;
}

/** Outside the round screen, so a page over it (Order, Stats) can say which of the two shows. */
export const roundPage = createStore<RoundPageState>()(() => ({ scores: false }));

export const setScoresShown = (scores: boolean) => roundPage.setState({ scores });

export function useRoundPage<T>(selector: (state: RoundPageState) => T): T {
  return useStore(roundPage, selector);
}
