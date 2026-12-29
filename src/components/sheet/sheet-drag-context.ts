import { createContext, useContext } from 'react';
import type { PanGesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';

interface SheetDrag {
  pan: PanGesture;
  heldByList: SharedValue<boolean>;
}

const SheetDragContext = createContext<SheetDrag | null>(null);

export const SheetDragProvider = SheetDragContext.Provider;

export function useSheetDragContext(): SheetDrag {
  const drag = useContext(SheetDragContext);
  if (!drag) throw new Error('SheetScroll must be inside a Sheet');
  return drag;
}
