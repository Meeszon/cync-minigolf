import { newTrack, placeTrack, printGate, startRoll, startSpin, stepTrack } from './dial-motion';

describe('dial motion', () => {
  it('rolls to the new spot over its duration, and lands exactly', () => {
    const t = newTrack(54, 5);
    startRoll(t, 0, 0, 0, 760);
    expect(stepTrack(t, 1000)).toBe(true);
    stepTrack(t, 1380);
    // Halfway: the turn is half done (ease-in-out), the position a little behind the curve.
    expect(t.yaw).toBeCloseTo(2.5);
    expect(t.angle).toBeGreaterThan(0);
    expect(t.angle).toBeLessThan(54);
    expect(stepTrack(t, 1760)).toBe(false);
    expect(t.angle).toBe(0);
    expect(t.yaw).toBe(0);
  });

  it('jumps the turn first when the ball’s live spot moved', () => {
    const t = newTrack(-180, 0);
    startRoll(t, -306, 1, 3, 760);
    stepTrack(t, 0);
    expect(t.yaw).toBe(3);
  });

  it('tumbles whole turns and ends facing you, with a nudge only on the way', () => {
    const t = newTrack(0, 0);
    startSpin(t, 1, 0, 0.1, 760, 0.03);
    stepTrack(t, 0);
    stepTrack(t, 200);
    expect(t.turn).toBeGreaterThan(Math.PI);
    expect(t.nudge).toBeGreaterThan(0);
    expect(stepTrack(t, 760)).toBe(false);
    expect(t.turn).toBe(0);
    expect(t.nudge).toBe(0);
  });

  it('carries a putt mid-tumble on about the same axis', () => {
    const t = newTrack(0, 0);
    startSpin(t, 1, 0, 0, 760, 0.03);
    stepTrack(t, 0);
    stepTrack(t, 100);
    const axis = [t.axisX, t.axisY, t.axisZ];
    const turn = t.turn;
    startSpin(t, 1, Math.PI, 0.2, 760, 0.03);
    expect([t.axisX, t.axisY, t.axisZ]).toEqual(axis);
    expect(t.turnFrom).toBe(turn);
    expect(t.turnTo).toBeCloseTo(4 * Math.PI);
  });

  it('keeps rolling while a putt tumbles, and the other way round', () => {
    const t = newTrack(54, 5);
    startRoll(t, 0, 0, 0, 760);
    stepTrack(t, 0);
    startSpin(t, 2, 0, 0, 980, 0.03);
    stepTrack(t, 760);
    expect(t.rolling).toBe(false);
    expect(t.spinning).toBe(true);
    expect(t.angle).toBe(0);
  });

  it('places a ball at once and ends any motion', () => {
    const t = newTrack(54, 5);
    startRoll(t, 0, 0, 0, 760);
    startSpin(t, 1, 0, 0, 760, 0.03);
    placeTrack(t, -306, 4);
    expect(stepTrack(t, 10)).toBe(false);
    expect(t.angle).toBe(-306);
    expect(t.turn).toBe(0);
  });

  it('lets a new print show only while the print faces away', () => {
    const t = newTrack(0, 0);
    t.pending = 2;
    t.rolling = true;
    // Facing you, or only half way round: not yet.
    expect(printGate(t, 0.9, true)).toBe('wait');
    expect(printGate(t, -0.3, true)).toBe('wait');
    // Round the back: the next one.
    expect(printGate(t, -0.8, true)).toBe('next');
    t.pending -= 1;
    // Still round the back: the one after waits until the print has faced you again.
    expect(printGate(t, -0.9, true)).toBe('wait');
    expect(printGate(t, 0.5, true)).toBe('wait');
    expect(printGate(t, -0.6, true)).toBe('next');
  });

  it('shows the last print at once while the ball is out of sight', () => {
    const t = newTrack(-180, 0);
    t.pending = 2;
    expect(printGate(t, 1, false)).toBe('all');
  });

  it('turns a still ball in view to change its print, and does nothing without one waiting', () => {
    const t = newTrack(0, 0);
    expect(printGate(t, 1, true)).toBe('wait');
    t.pending = 1;
    expect(printGate(t, 1, true)).toBe('tumble');
  });
});
