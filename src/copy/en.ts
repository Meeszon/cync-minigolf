import { formatSigned } from '@/format/numbers';

import { englishRules, pluralsOf } from './plural';

const { plural, ordinal } = pluralsOf(englishRules);

const nth = (n: number) => ordinal(n, { one: '#st', two: '#nd', few: '#rd', other: '#th' });

const strokes = (n: number) => plural(n, { one: '# stroke', other: '# strokes' });

const vsParSaid = (diff: number) =>
  diff === 0 ? 'even par' : `${Math.abs(diff)} ${diff < 0 ? 'under' : 'over'} par`;

const playerStatus = { putting: 'putting on', toPlay: 'still to play', played: 'played' };

const seatLabel = (colorName: string, yours: boolean) =>
  `${colorName} ball, ${yours ? 'your name' : 'name'} (left empty, this player is called ${colorName})`;

export const en = {
  common: {
    help: 'Help',
    gotIt: 'Got it',
    close: 'Close',
    cancel: 'Cancel',
    delete: 'Delete',
    numberPad: 'Number pad',
    ordinal: nth,
    strokes,
  },

  error: {
    title: 'Something went wrong',
    line: 'Sorry about that. Give it another go.',
    retry: 'Try again',
  },

  nav: {
    main: 'Main',
    join: 'Join a round',
    order: 'Order food and drinks',
    orderCoupon: 'Order food and drinks, free coupon waiting',
    stats: 'Stats',
    scores: 'Scores',
    backToRound: (hole: number) => `Back to the round, hole ${hole}`,
    roundOver: (played: number, holes: number) => `Your round, ${played} of ${holes} holes played`,
  },

  // OPEN: Help copy, written by us, for the designer and venue to confirm.
  help: {
    join: {
      label: 'Join a round',
      lines: [
        'Tap the camera window to scan the QR code on your receipt, or tap the boxes and type its 4-digit code.',
        'Any of you can join on your own phone. Whoever has the app keeps score for the balls nobody joined.',
      ],
    },
    pickCourse: {
      label: 'Your course',
      lines: [
        'Swipe to see each course, then tap Play to start your round on it.',
        'Skill shows how tricky a course is: three dots is our hardest.',
      ],
    },
    pickBall: {
      label: 'Your ball',
      lines: [
        'Each player plays the whole round with one of these balls, always the same one.',
        'Tap the one in your hand, by its logo color. A ball someone else picked is taken.',
      ],
    },
    yourName: {
      label: 'Your name',
      lines: [
        'Your name shows next to your ball on your group’s scoreboard and on the venue’s leaderboards.',
        'Picked the wrong ball? Go back and choose another.',
      ],
    },
    yourGroup: {
      label: 'Your group',
      lines: [
        'Friends can join on their own phones with the same receipt.',
        'Balls nobody picked are open: name them here, or they go by their color. You can change names during the round.',
      ],
    },
    groupInRound: {
      label: 'Your group',
      lines: [
        'Adding or removing a player? Ask at the front desk. They add players to your round or take them out.',
        'Here you can change your own name and the names you added.',
      ],
    },
    order: {
      label: 'Order',
      lines: [
        'Pick what you like. We bring it to the hole you’re on, or to your table: tap the pin up here and scan its code.',
        'Your first order opens a tab on your card. Order as often as you like and pay once, when you’re done.',
      ],
    },
    stats: {
      label: 'Course stats',
      lines: [
        'Every round finished here today, this week or this month: how many, the average score against par, and the holes in one.',
        'The leaderboard ranks each player’s round against par. Once your round is over, your group shows up at its places.',
      ],
    },
    returnBalls: {
      label: 'Return balls',
      lines: [
        'Bring every ball back to the front desk. They check them in.',
        'Once they have, your round is closed and this phone is ready for the next one.',
      ],
    },
  },

  /** The group list, on Pick your ball and on Your group in the round. */
  group: {
    unreachable: "Couldn't reach the round. Check your connection and try again.",
    list: 'Players in this round',
    you: 'You',
    joinedTag: (named: boolean) => (named ? 'Joined' : 'Joining'),
    /** VoiceOver: a name field, your own or an open seat's. */
    fieldLabel: seatLabel,
    join: {
      title: 'Who’s playing?',
      line: 'Add a name to every open ball.',
      button: 'Join the round',
    },
    inRound: {
      header: 'Your group',
      title: 'Who’s playing?',
      line: 'Tap a name to change it.',
      button: 'Back to the round',
      close: 'Back to the round',
      help: 'Adding or removing a player',
    },
  },

  /** The scorecard's VoiceOver words, in the round and on Results. */
  scores: {
    place: nth,
    /** Vs par as the round shows it: "−2", "E", "+1". */
    vsPar: (diff: number) => formatSigned(diff, 'E'),
    column: ({
      name,
      vsPar,
      total,
      place,
      status,
      hole,
    }: {
      name: string;
      vsPar: number;
      total: number;
      place: string;
      status: keyof typeof playerStatus | null;
      hole: number | null;
    }) =>
      `${name}, ${vsParSaid(vsPar)}, ${strokes(total)}${status ? `, ${playerStatus[status]} hole ${hole}` : ''}, ${place}`,
    cell: ({
      name,
      state,
      strokes: count,
      vsPar,
    }: {
      name: string;
      state: 'empty' | 'playing' | 'done';
      strokes: number | null;
      vsPar: number | null;
    }) => {
      if (state === 'empty') return `${name} not played`;
      if (state === 'playing') return `${name} ${count} so far`;
      if (vsPar !== null) return `${name} ${vsParSaid(vsPar)}`;
      return `${name} ${count}`;
    },
    row: (hole: number, current: boolean, cells: string[]) =>
      `Hole ${hole}${current ? ', being played' : ''}: ${cells.join(', ')}`,
    grid: (holes: number, current: number | null) =>
      current === null ? `Scorecard, ${holes} holes` : `Scorecard, hole ${current} of ${holes}`,
  },
};

/** Every language's catalogue has this shape: a missing key or a wrong argument fails typecheck. */
export type Copy = typeof en;
