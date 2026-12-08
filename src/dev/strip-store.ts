// Outside the strip, so its place survives the round screen being remounted.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import type { HoleCount } from '@/round/simulator';

import type { Dock } from './dock';

const KEY = 'dev.strip';

interface StripState {
  collapsed: boolean;
  /** Null: not moved yet. */
  dock: Dock | null;
  ballCount: number;
  holes: HoleCount;
  setBallCount: (count: number) => void;
  setHoles: (holes: HoleCount) => void;
  setCollapsed: (collapsed: boolean) => void;
  setDock: (dock: Dock) => void;
}

export const useStripStore = create<StripState>()((set, get) => {
  const save = () => {
    const { collapsed, dock, ballCount, holes } = get();
    void AsyncStorage.setItem(KEY, JSON.stringify({ collapsed, dock, ballCount, holes })).catch(
      () => undefined,
    );
  };
  return {
    collapsed: false,
    dock: null,
    ballCount: 4,
    holes: 18,
    setBallCount: (ballCount) => {
      set({ ballCount });
      save();
    },
    setHoles: (holes) => {
      set({ holes });
      save();
    },
    setCollapsed: (collapsed) => {
      set({ collapsed });
      save();
    },
    setDock: (dock) => {
      set({ dock });
      save();
    },
  };
});

if (__DEV__) {
  void AsyncStorage.getItem(KEY)
    .then((json) => {
      if (!json) return;
      const saved = JSON.parse(json) as Partial<
        Pick<StripState, 'collapsed' | 'dock' | 'ballCount' | 'holes'>
      >;
      useStripStore.setState({
        collapsed: saved.collapsed === true,
        ballCount:
          typeof saved.ballCount === 'number' && saved.ballCount >= 2 && saved.ballCount <= 6
            ? saved.ballCount
            : 4,
        holes: saved.holes === 9 ? 9 : 18,
        dock:
          saved.dock && (saved.dock.side === 'left' || saved.dock.side === 'right')
            ? { side: saved.dock.side, y: Number(saved.dock.y) || 0 }
            : null,
      });
    })
    .catch(() => undefined);
}
