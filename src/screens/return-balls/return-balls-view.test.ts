import { gameState, type Round, type RoundEvent } from '@/domain';

import { returnBallsView } from './return-balls-view';

const colours = ['Blue', 'Red', 'Pink', 'Purple', 'Orange', 'Green'];

function roundOf(balls: number, holes = 3, dayPass = false): Round {
  return {
    id: 'round-1',
    joinCode: '1234',
    venue: 'cync',
    dayPass,
    course: { holes: Array.from({ length: holes }, (_, i) => ({ number: i + 1, par: 3 })) },
    balls: colours.slice(0, balls).map((c) => ({ id: c.toLowerCase(), colorName: c })),
  };
}

function viewOf(balls: number, played: number, holes = 3, dayPass = false, returned = false) {
  const round = roundOf(balls, holes, dayPass);
  const events: RoundEvent[] = [];
  for (let hole = 1; hole <= played; hole++) {
    for (const ball of round.balls) {
      events.push({ type: 'stroke', hole, ball: ball.id, seq: events.length + 1 });
      events.push({ type: 'ballHoled', hole, ball: ball.id, seq: events.length + 1 });
    }
  }
  if (returned) events.push({ type: 'roundEnded', seq: events.length + 1 });
  return returnBallsView(gameState(round, events, { strokeCap: 9 }), round);
}

describe('returnBallsView', () => {
  it('shows every ball of the group, in group order, by its print colour', () => {
    expect(viewOf(3, 3).balls).toEqual([
      { ball: 'blue', print: '#0B6FD8' },
      { ball: 'red', print: '#D7191C' },
      { ball: 'pink', print: '#E04FA0' },
    ]);
  });

  it('counts the balls in words', () => {
    expect(viewOf(4, 3).line).toBe(
      'Don’t forget to bring all four back to the front desk before you leave.',
    );
    expect(viewOf(6, 3).line).toBe(
      'Don’t forget to bring all six back to the front desk before you leave.',
    );
  });

  it('says both for two balls', () => {
    expect(viewOf(2, 3).line).toBe(
      'Don’t forget to bring both back to the front desk before you leave.',
    );
  });

  it('names the balls for VoiceOver', () => {
    expect(viewOf(3, 3).ballsLabel).toBe('3 balls to hand in: Blue, Red, Pink');
  });

  it('labels the nav with the holes played', () => {
    expect(viewOf(2, 3, 3).navLabel).toBe('Your round, 3 of 3 holes played');
    expect(viewOf(2, 2, 18).navLabel).toBe('Your round, 2 of 18 holes played');
  });

  it('draws smaller balls from five on', () => {
    expect(viewOf(4, 1).ballSize).toBe(64);
    expect(viewOf(5, 1).ballSize).toBe(54);
    expect(viewOf(5, 1).overlap).toBe(9);
    expect(viewOf(4, 1).overlap).toBe(10);
  });

  it('asks for the balls back, with no next round, without a day pass', () => {
    const view = viewOf(3, 3);
    expect(view.title).toBe('Return your balls');
    expect(view.playAnother).toBe(false);
  });

  it('offers another round on a day pass while the balls are out', () => {
    const view = viewOf(3, 3, 3, true);
    expect(view.title).toBe('Done for today?');
    expect(view.line).toBe(
      'Your day pass covers more rounds. When you’re done, bring every ball back to the front desk.',
    );
    expect(view.playAnother).toBe(true);
    expect(viewOf(3, 3, 3, true, true).playAnother).toBe(false);
  });
});
