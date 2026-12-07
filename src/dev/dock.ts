// DEV TOOL: where the dev strip sits. It docks to the left or right edge of the screen, at any
// height between the safe areas; a drag moves it and it docks to the nearer edge on release.

export type DockSide = 'left' | 'right';

export interface Dock {
  side: DockSide;
  /** Its top edge (pt from the top of the screen). */
  y: number;
}

export interface DockArea {
  width: number;
  height: number;
  /** Kept clear at the top and the bottom (the safe areas). */
  top: number;
  bottom: number;
  /** The gap to the edge it is docked to. */
  inset: number;
}

export interface DockSize {
  width: number;
  height: number;
}

/** Its left edge, docked. */
export function dockX(dock: Dock, size: DockSize, area: DockArea): number {
  return dock.side === 'left' ? area.inset : area.width - area.inset - size.width;
}

/** The dock with its height kept on screen (it may have grown, or the screen turned). */
export function clampDock(dock: Dock, size: DockSize, area: DockArea): Dock {
  const max = Math.max(area.top, area.height - area.bottom - size.height);
  return { side: dock.side, y: Math.min(max, Math.max(area.top, dock.y)) };
}

/** Where it docks after being dragged by (dx, dy): the nearer edge, its height kept on screen. */
export function dockAfterDrag(
  start: Dock,
  drag: { dx: number; dy: number },
  size: DockSize,
  area: DockArea,
): Dock {
  const centre = dockX(start, size, area) + drag.dx + size.width / 2;
  const side: DockSide = centre < area.width / 2 ? 'left' : 'right';
  return clampDock({ side, y: start.y + drag.dy }, size, area);
}
