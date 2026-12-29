import { closesWhenLetGo, draggedTo, scrimAt } from './sheet-drag';

describe('closesWhenLetGo', () => {
  const cardHeight = 400;

  it('closes past 40% of the card, and not before', () => {
    expect(closesWhenLetGo({ pulled: 170, cardHeight, velocity: 0 })).toBe(true);
    expect(closesWhenLetGo({ pulled: 150, cardHeight, velocity: 0 })).toBe(false);
  });

  it('closes on a flick down from a short pull, not on a slow one', () => {
    expect(closesWhenLetGo({ pulled: 20, cardHeight, velocity: 900 })).toBe(true);
    expect(closesWhenLetGo({ pulled: 20, cardHeight, velocity: 200 })).toBe(false);
  });

  it('stays on a flick back up, however far down, and when held above its place', () => {
    expect(closesWhenLetGo({ pulled: 300, cardHeight, velocity: -900 })).toBe(false);
    expect(closesWhenLetGo({ pulled: -5, cardHeight, velocity: 900 })).toBe(false);
  });
});

describe('draggedTo', () => {
  it('follows the finger down one to one and gives only a little upward', () => {
    expect(draggedTo(1, 100, 400)).toBe(0.75);
    const up = (draggedTo(1, -200, 400) - 1) * 400;
    expect(up).toBeGreaterThan(0);
    expect(up).toBeLessThan(24);
  });
});

describe('scrimAt', () => {
  it('goes on from the scrim it was caught at, to clear and to full', () => {
    const grab = { p: 0.6, scrim: 0.8 };
    expect(scrimAt(0.6, grab)).toBeCloseTo(0.8);
    expect(scrimAt(0, grab)).toBe(0);
    expect(scrimAt(1, grab)).toBe(1);
  });
});
