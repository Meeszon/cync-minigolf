import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

interface JoinLinkState {
  code: string | null;
}

export const joinLink = createStore<JoinLinkState>()(() => ({ code: null }));

export const openJoinLink = (code: string) => joinLink.setState({ code });

export const takeJoinLink = () => joinLink.setState({ code: null });

export function useJoinLink(): string | null {
  return useStore(joinLink, (state) => state.code);
}
