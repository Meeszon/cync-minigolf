import { clampDock, dockAfterDrag, dockX, type DockArea } from './dock';

const area: DockArea = { width: 375, height: 812, top: 50, bottom: 34, inset: 6 };
const size = { width: 100, height: 200 };

describe('the dev strip dock', () => {
  it('sits against the edge it is docked to', () => {
    expect(dockX({ side: 'left', y: 100 }, size, area)).toBe(6);
    expect(dockX({ side: 'right', y: 100 }, size, area)).toBe(375 - 6 - 100);
  });

  it('docks to the nearer edge after a drag', () => {
    const start = { side: 'right' as const, y: 100 };
    // Its centre ends up left of the middle.
    expect(dockAfterDrag(start, { dx: -200, dy: 0 }, size, area).side).toBe('left');
    // Not far enough.
    expect(dockAfterDrag(start, { dx: -60, dy: 0 }, size, area).side).toBe('right');
  });

  it('keeps its height between the safe areas', () => {
    const start = { side: 'left' as const, y: 100 };
    expect(dockAfterDrag(start, { dx: 0, dy: -500 }, size, area).y).toBe(50);
    expect(dockAfterDrag(start, { dx: 0, dy: 900 }, size, area).y).toBe(812 - 34 - 200);
    expect(dockAfterDrag(start, { dx: 0, dy: 40 }, size, area).y).toBe(140);
  });

  it('stays at the top when it is taller than the room it has', () => {
    expect(clampDock({ side: 'left', y: 300 }, { width: 100, height: 900 }, area).y).toBe(50);
  });
});
