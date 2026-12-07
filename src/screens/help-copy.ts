import type { HelpCopy } from '@/components/sheet/help-sheet';

// OPEN: Help copy, written by us, for the designer and venue to confirm.
export const HELP_COPY = {
  join: {
    label: 'Join a round',
    title: 'Find your round',
    lines: [
      'Scan the QR code on your receipt, or tap Type the 4 digits and enter the code from it.',
      'Everyone can join on their own phone, or one phone can keep score for the whole group.',
    ],
  },
  pickBall: {
    label: 'Your ball',
    title: 'Which ball is yours?',
    lines: [
      'Tap the ball with the same logo color as the one in your hand.',
      'Your ball counts your strokes, so pick the right one. A ball someone else picked is taken.',
    ],
  },
  yourName: {
    label: 'Your name',
    title: 'Why a name?',
    lines: [
      'Your group sees it on the scoreboard, next to your ball.',
      'Picked the wrong ball? Go back and choose another.',
    ],
  },
  yourGroup: {
    label: 'Your group',
    title: 'Playing together',
    lines: [
      'Friends can join on their own phones with the same receipt.',
      'Balls nobody picked are open: name them here, or they go by their color. You can change names during the round.',
    ],
  },
  round: {
    label: 'The round',
    title: 'How it works',
    lines: [
      'Put the first ball in the white circle on the tee. The round starts by itself.',
      'Your ball counts every stroke. Play the hole out, then the next player goes.',
      'A score wrong? Fix it with the pen up here once you’re playing.',
    ],
  },
  groupInRound: {
    label: 'Your group',
    title: 'Adding or removing a player?',
    lines: [
      'Ask at the front desk. They add players to your round or take them out. Here you can change your own name and the names you added.',
    ],
  },
  returnBalls: {
    label: 'Return balls',
    title: 'Why hand them in?',
    lines: [
      'Bring every ball back to the front desk. They check them in.',
      'Once they have, your round is closed and this phone is ready for the next one.',
    ],
  },
} as const satisfies Record<string, HelpCopy>;
