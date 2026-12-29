import { t } from '@/copy';
import type { Ball, Player } from '@/domain';

import {
  claimRefusedMessage,
  initialPickState,
  isNaming,
  pageHelp,
  nameForField,
  noPickMessage,
  pageTitle,
  pickedBall,
  pickReducer,
  seatsFor,
  startingState,
  swipesBack,
  takenMessage,
  type PickAction,
  type PickState,
} from './pick-ball-view';

const balls: Ball[] = [
  { id: 'blue', colorName: 'Blue' },
  { id: 'red', colorName: 'Red' },
  { id: 'green', colorName: 'Green' },
];

function player(ball: string, over: Partial<Player> = {}): Player {
  const colorName = balls.find((b) => b.id === ball)!.colorName;
  return { ball, name: colorName, named: false, claimed: false, ...over };
}

const open = balls.map((b) => player(b.id));

function run(actions: PickAction[], from: PickState = initialPickState) {
  return actions.reduce(pickReducer, from);
}

describe('seatsFor', () => {
  it('shows every ball by its colour while nobody has one', () => {
    const seats = seatsFor(balls, open, null);
    expect(seats.map((s) => s.label)).toEqual(['Blue', 'Red', 'Green']);
    expect(seats.every((s) => !s.taken && !s.mine)).toBe(true);
    expect(seats[0].print).toBe('#0B6FD8');
  });

  it('marks balls other phones have, by their player’s name once they typed one', () => {
    const players = [
      player('blue', { claimed: true, named: true, name: 'Mike' }),
      player('red', { claimed: true }),
      player('green'),
    ];
    const seats = seatsFor(balls, players, null);
    expect(seats.map((s) => [s.taken, s.label, s.holder])).toEqual([
      [true, 'Mike', 'Mike'],
      [true, 'Red', null],
      [false, 'Green', null],
    ]);
  });

  it('does not count this phone’s own ball as taken', () => {
    const players = [player('blue'), player('red', { claimed: true }), player('green')];
    const seats = seatsFor(balls, players, 'red');
    expect(seats[1]).toMatchObject({ mine: true, taken: false, label: 'Red' });
  });
});

describe('pickedBall', () => {
  it('is nothing until a ball is tapped', () => {
    expect(pickedBall(seatsFor(balls, open, null), null)).toBeNull();
  });

  it('is the tapped ball while it is free', () => {
    expect(pickedBall(seatsFor(balls, open, null), 'red')).toBe('red');
  });

  it('lets go of a tapped ball that another phone takes', () => {
    const players = [player('blue'), player('red', { claimed: true }), player('green')];
    expect(pickedBall(seatsFor(balls, players, null), 'red')).toBeNull();
  });

  it('picks the last free ball for you', () => {
    const players = [
      player('blue', { claimed: true }),
      player('red', { claimed: true }),
      player('green'),
    ];
    expect(pickedBall(seatsFor(balls, players, null), null)).toBe('green');
  });

  it('is this phone’s own ball (after a relaunch) until another free ball is tapped', () => {
    const players = [player('blue'), player('red', { claimed: true }), player('green')];
    const seats = seatsFor(balls, players, 'red');
    expect(pickedBall(seats, null)).toBe('red');
    expect(pickedBall(seats, 'blue')).toBe('blue');
  });
});

describe('names', () => {
  it('starts the field with the typed name, never with the colour', () => {
    expect(nameForField(player('blue'))).toBe('');
    expect(nameForField(player('blue', { named: true, name: 'Robin' }))).toBe('Robin');
    expect(nameForField(undefined)).toBe('');
  });
});

describe('messages', () => {
  const [blue] = seatsFor(
    balls,
    [player('blue', { claimed: true, named: true, name: 'Mike' })],
    null,
  );

  it('says who has a taken ball', () => {
    expect(takenMessage(blue)).toBe('Mike has the blue ball. Ask them to swap if it is yours.');
    const [red] = seatsFor([balls[1]], [player('red', { claimed: true })], null);
    expect(takenMessage(red)).toBe(
      'Someone else has the red ball. Ask them to swap if it is yours.',
    );
  });

  it('sends a guest to the group or the desk once every ball is taken', () => {
    const all = balls.map((b) => player(b.id, { claimed: true }));
    expect(noPickMessage(seatsFor(balls, all, null))).toBe(t().pickBall.full);
    expect(noPickMessage(seatsFor(balls, open, null))).toBe(t().pickBall.noPick);
  });

  it('explains a refused claim', () => {
    expect(claimRefusedMessage('ballTaken', blue)).toBe(
      'Someone just took the blue ball. Check the logo color on yours.',
    );
    expect(claimRefusedMessage('unreachable', blue)).toMatch(/Couldn't reach the round/);
  });
});

describe('pickReducer', () => {
  it('goes on to Your group and back to Your name', () => {
    const named = run([
      { type: 'select', ball: 'red' },
      { type: 'rise', name: '' },
      { type: 'landed' },
      { type: 'typed', name: 'Sam' },
      { type: 'save' },
    ]);
    let s = run([{ type: 'seat' }], named);
    expect(s.phase).toBe('seating');
    expect(pageTitle(s.phase)).toBe('Your group');
    s = run([{ type: 'seated' }], s);
    expect(s.phase).toBe('group');
    expect(run([{ type: 'join' }], s).phase).toBe('joining');
    expect(run([{ type: 'join' }, { type: 'joinDone' }], s).phase).toBe('group');
    s = run([{ type: 'back' }], s);
    expect(s.phase).toBe('unseating');
    expect(isNaming(s.phase)).toBe(true);
    expect(run([{ type: 'unseated' }], s)).toMatchObject({ phase: 'name', name: 'Sam' });
  });

  it('starts on Your name for this phone’s ball, or on Your group once it has a name', () => {
    const mine = { ball: 'red', name: 'Sam', named: true, claimed: true };
    expect(startingState(mine)).toMatchObject({ phase: 'group', selected: 'red', name: 'Sam' });
    expect(startingState({ ...mine, name: 'Red', named: false })).toMatchObject({
      phase: 'name',
      selected: 'red',
      name: '',
    });
    expect(startingState(undefined).phase).toBe('pick');
  });

  it('claims, rises, lands on Your name and saves the name', () => {
    let s = run([{ type: 'select', ball: 'red' }, { type: 'claim' }]);
    expect(s).toMatchObject({ phase: 'claiming', selected: 'red' });
    s = run([{ type: 'rise', name: 'Robin' }, { type: 'landed' }], s);
    expect(s).toMatchObject({ phase: 'name', name: 'Robin' });
    s = run([{ type: 'typed', name: 'Sam' }, { type: 'save' }], s);
    expect(s.phase).toBe('saving');
    expect(run([{ type: 'saved' }], s)).toMatchObject({ phase: 'name', name: 'Sam' });
  });

  it('goes back to picking, with nothing picked, when the claim is refused', () => {
    const s = run([{ type: 'select', ball: 'red' }, { type: 'claim' }, { type: 'refused' }]);
    expect(s).toMatchObject({ phase: 'pick', selected: null, name: '' });
  });

  it('takes no taps while the ball is away', () => {
    const s = run([
      { type: 'select', ball: 'red' },
      { type: 'rise', name: '' },
    ]);
    expect(run([{ type: 'select', ball: 'blue' }], s).selected).toBe('red');
    expect(run([{ type: 'claim' }], s)).toBe(s);
  });

  it('rewinds to Pick your ball on Back, during the rise or on Your name', () => {
    const rising = run([{ type: 'rise', name: '' }]);
    expect(run([{ type: 'back' }], rising).phase).toBe('returning');
    const named = run([{ type: 'landed' }], rising);
    const back = run([{ type: 'back' }, { type: 'returned' }], named);
    expect(back.phase).toBe('pick');
  });

  it('only takes a name on Your name', () => {
    expect(run([{ type: 'typed', name: 'Alex' }]).name).toBe('');
  });

  it('asks for a name, shaking the field, until one is typed', () => {
    const named = run([{ type: 'rise', name: '' }, { type: 'landed' }]);
    const once = run([{ type: 'refuseName', problem: 'empty' }], named);
    expect(once).toMatchObject({ phase: 'name', nameError: 'empty', shakeCount: 1 });
    expect(run([{ type: 'refuseName', problem: 'empty' }], once).shakeCount).toBe(2);
    expect(run([{ type: 'typed', name: 'S' }], once).nameError).toBeNull();
  });

  it('keeps what was typed when the ball goes up again after Back', () => {
    const typed = run([
      { type: 'rise', name: '' },
      { type: 'landed' },
      { type: 'typed', name: 'Sam' },
      { type: 'back' },
      { type: 'returned' },
      { type: 'rise', name: '' },
    ]);
    expect(typed.name).toBe('Sam');
  });

  it('does not save twice', () => {
    const saving = run([{ type: 'rise', name: '' }, { type: 'landed' }, { type: 'save' }]);
    expect(run([{ type: 'save' }], saving)).toBe(saving);
    expect(run([{ type: 'back' }], saving)).toBe(saving);
  });
});

describe('swipesBack', () => {
  it('goes back from a step at rest, and never out of the round', () => {
    expect(swipesBack('pick', false)).toBe(true);
    expect(swipesBack('pick', true)).toBe(false);
    expect(swipesBack('name', true)).toBe(true);
    expect(swipesBack('group', true)).toBe(true);
    for (const phase of ['claiming', 'rising', 'saving', 'seating', 'joining'] as const) {
      expect(swipesBack(phase, false)).toBe(false);
    }
    expect(swipesBack('returning', false)).toBe(false);
    expect(swipesBack('unseating', false)).toBe(false);
  });
});

describe('pageHelp', () => {
  it('explains the page that shows', () => {
    expect(pageHelp('pick')).toBe(t().help.pickBall);
    expect(pageHelp('claiming')).toBe(t().help.pickBall);
    expect(pageHelp('name')).toBe(t().help.yourName);
    expect(pageHelp('group')).toBe(t().help.yourGroup);
  });
});
