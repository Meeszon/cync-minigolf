import { navNeighbours } from './nav-neighbours';

const all = { started: false, order: true, stats: true };

describe('the pages beside the one on show', () => {
  it('has Order and Stats beside Join and a round not yet started', () => {
    expect(navNeighbours(all)).toEqual({ left: 'order', right: 'stats' });
  });

  it('has Scores in Stats’ place once the round has started, also with Stats off', () => {
    expect(navNeighbours({ ...all, started: true }).right).toBe('scores');
    expect(navNeighbours({ ...all, started: true, stats: false }).right).toBe('scores');
  });

  it('goes from the side pages to the centre only', () => {
    expect(navNeighbours({ ...all, active: 'order' })).toEqual({ right: 'centre' });
    expect(navNeighbours({ ...all, active: 'stats' })).toEqual({ left: 'centre' });
    expect(navNeighbours({ ...all, active: 'scores' })).toEqual({ left: 'centre' });
  });

  it('has no page where the venue has no tab', () => {
    expect(navNeighbours({ started: false, order: false, stats: false })).toEqual({});
  });
});
