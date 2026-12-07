// DEV TOOL: the dev strip's place and whether it is folded up, kept across relaunches. Lives
// outside the strip, so it keeps its place when the round screen is made again (a new round,
// Replay).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import type { Dock } from './dock';

const KEY = 'dev.strip';

interface StripState {
  collapsed: boolean;
  /** Null: not moved yet (the strip's default place). */
  dock: Dock | null;
  /** The balls of a new round made from the strip. */
  ballCount: number;
  setBallCount: (count: number) => void;
  setCollapsed: (collapsed: boolean) => void;
  setDock: (dock: Dock) => void;
}

export const useStripStore = create<StripState>()((set, get) => {
  const save = () => {
    const { collapsed, dock, ballCount } = get();
    void AsyncStorage.setItem(KEY, JSON.stringify({ collapsed, dock, ballCount })).catch(
      () => undefined,
    );
  };
  return {
    collapsed: false,
    dock: null,
    ballCount: 4,
    setBallCount: (ballCount) => {
      set({ ballCount });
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
        Pick<StripState, 'collapsed' | 'dock' | 'ballCount'>
      >;
      useStripStore.setState({
        collapsed: saved.collapsed === true,
        ballCount:
          typeof saved.ballCount === 'number' && saved.ballCount >= 2 && saved.ballCount <= 6
            ? saved.ballCount
            : 4,
        dock:
          saved.dock && (saved.dock.side === 'left' || saved.dock.side === 'right')
            ? { side: saved.dock.side, y: Number(saved.dock.y) || 0 }
            : null,
      });
    })
    .catch(() => undefined);
}
