import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface RoundPageState {
  scores: boolean;
  toResultsNow: boolean;
}

export const roundPage = createStore<RoundPageState>()(() => ({
  scores: false,
  toResultsNow: false,
}));

export const setScoresShown = (scores: boolean) => roundPage.setState({ scores });

export const setToResultsNow = (toResultsNow: boolean) => roundPage.setState({ toResultsNow });

export function useRoundPage<T>(selector: (state: RoundPageState) => T): T {
  return useStore(roundPage, selector);
}
