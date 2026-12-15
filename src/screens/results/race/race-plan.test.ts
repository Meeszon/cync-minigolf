import {
  RACE,
  axisLabelAt,
  headsAt,
  holeAt,
  raceGeometry,
  raceX,
  raceY,
  replayFrame,
  replayLength,
  restFrame,
  scrubFrame,
  startFrame,
} from './race-plan';

const nine = raceGeometry(342, 300, { holes: 9, lo: -2, hi: 2 });
const eighteen = raceGeometry(342, 300, { holes: 18, lo: -4, hi: 6 });

describe('the race chart', () => {
  it('lays the holes between the gutters, under par at the top', () => {
    expect(nine.x0).toBe(48);
    expect(nine.x1).toBe(300);
    expect(nine.height).toBe(RACE.top + 300 + RACE.bottom);
    const rest = restFrame(nine);
    expect(raceX(nine, rest, 0)).toBe(48);
    expect(raceX(nine, rest, 9)).toBe(300);
    expect(raceY(nine, -2)).toBe(RACE.top);
    expect(raceY(nine, 2)).toBe(RACE.top + 300);
  });

  it('replays 650 ms a hole on 9 holes, easing in and out of each', () => {
    expect(replayLength(9)).toBe(9 * 650);
    expect(replayFrame(nine, 0).played).toBe(0);
    expect(replayFrame(nine, 650).played).toBeCloseTo(1);
    expect(replayFrame(nine, 325).played).toBeCloseTo(0.5);
    expect(replayFrame(nine, 100).played).toBeLessThan(100 / 650);
    expect(replayFrame(nine, 99999)).toEqual(restFrame(nine));
  });

  it('follows the balls on 18 holes, then eases back to the whole round', () => {
    expect(replayLength(18)).toBe(18 * 480 + 900);
    const start = startFrame(eighteen);
    expect(start.holeWidth).toBeCloseTo(eighteen.zoomW);
    const mid = replayFrame(eighteen, 12 * 480);
    expect(mid.holeWidth).toBeCloseTo(eighteen.zoomW);
    // The balls stay at the anchor once the view scrolls.
    expect(raceX(eighteen, mid, mid.played)).toBeCloseTo(eighteen.anchor);
    const back = replayFrame(eighteen, 18 * 480 + 450);
    expect(back.holeWidth).toBeLessThan(eighteen.zoomW);
    expect(back.holeWidth).toBeGreaterThan(eighteen.fitW);
    expect(replayFrame(eighteen, 18 * 480 + 900)).toEqual(restFrame(eighteen));
  });

  it('finds the hole under the finger', () => {
    expect(holeAt(nine, 0)).toBe(0);
    expect(holeAt(nine, 48 + 28 * 3.4)).toBe(3);
    expect(holeAt(nine, 999)).toBe(9);
    expect(scrubFrame(nine, 4)).toMatchObject({ played: 4, mode: 2 });
  });

  describe('the balls', () => {
    it('sit on their lines, the leader crowned', () => {
      const lines = [
        [0, 1, 2],
        [0, -1, -2],
      ];
      const g = raceGeometry(342, 300, { holes: 2, lo: -2, hi: 2 });
      const heads = headsAt(g, lines, [1, 0], restFrame(g));
      expect(heads.y).toEqual([raceY(g, 2), raceY(g, -2)]);
      expect(heads.leader).toBe(1);
      expect(heads.crownY).toBe(heads.y[1] - RACE.crownLift);
      expect(heads.hole).toBe(2);
    });

    it('spread apart when they would touch, the leader on top', () => {
      const lines = [
        [0, 0],
        [0, 0],
        [0, 0],
      ];
      const g = raceGeometry(342, 300, { holes: 1, lo: -2, hi: 2 });
      const heads = headsAt(g, lines, [2, 0, 1], restFrame(g));
      const gap = RACE.headRadius * 2 + 1;
      expect(heads.leader).toBe(1);
      expect(heads.y[1]).toBeCloseTo(raceY(g, 0) - gap);
      expect(heads.y[2]).toBeCloseTo(raceY(g, 0));
      expect(heads.y[0]).toBeCloseTo(raceY(g, 0) + gap);
    });

    it('stay inside the plot', () => {
      const g = raceGeometry(342, 300, { holes: 1, lo: -2, hi: 2 });
      const heads = headsAt(
        g,
        [
          [0, -2],
          [0, -2],
        ],
        [0, 1],
        restFrame(g),
      );
      expect(Math.min(...heads.y)).toBeGreaterThanOrEqual(RACE.top - 2);
    });

    it('move between holes as the replay runs', () => {
      const lines = [[0, 2]];
      const g = raceGeometry(342, 300, { holes: 1, lo: -2, hi: 2 });
      const half = headsAt(g, lines, [0], { played: 0.5, holeWidth: g.fitW, scroll: 0, mode: 0 });
      expect(half.y[0]).toBeCloseTo(raceY(g, 1));
    });
  });

  describe('the hole numbers', () => {
    it('all show at rest when there is room, the even ones when there is not', () => {
      expect([1, 2, 9].map((q) => axisLabelAt(nine, restFrame(nine), q).shown)).toEqual([
        true,
        true,
        true,
      ]);
      const rest = restFrame(eighteen);
      expect(axisLabelAt(eighteen, rest, 3).shown).toBe(false);
      expect(axisLabelAt(eighteen, rest, 4).shown).toBe(true);
    });

    it('make the hole being played bold while replaying', () => {
      const f = replayFrame(nine, 650 * 4.5);
      expect(axisLabelAt(nine, f, 4)).toMatchObject({ current: true, shown: true });
      expect(axisLabelAt(nine, f, 5).current).toBe(false);
    });
  });
});
