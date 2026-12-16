import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface RoundPageState {
  scores: boolean;
}

export const roundPage = createStore<RoundPageState>()(() => ({ scores: false }));

export const setScoresShown = (scores: boolean) => roundPage.setState({ scores });

export function useRoundPage<T>(selector: (state: RoundPageState) => T): T {
  return useStore(roundPage, selector);
}
