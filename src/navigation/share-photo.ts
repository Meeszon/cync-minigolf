import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { roundStore } from '@/round/app-round';

const sharePhoto = createStore<{ uri: string | null }>()(() => ({ uri: null }));

roundStore.subscribe(({ joinCode }, { joinCode: was }) => {
  if (joinCode !== was) sharePhoto.setState({ uri: null });
});

export const keepSharePhoto = (uri: string) => sharePhoto.setState({ uri });

export function useSharePhoto(): string | null {
  return useStore(sharePhoto, (s) => s.uri);
}
