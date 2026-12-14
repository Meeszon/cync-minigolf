import type { HelpCopy } from '@/components/sheet/help-sheet';

// OPEN: Help copy, written by us, for the designer and venue to confirm.
export const HELP_COPY = {
  join: {
    label: 'Join a round',
    lines: [
      'Tap the camera window to scan the QR code on your receipt, or tap the boxes and type its 4-digit code.',
      'Any of you can join on your own phone. Whoever has the app keeps score for the balls nobody joined.',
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
  round: {
    label: 'The round',
    lines: [
      'Put the first ball in the white circle on the tee. The round starts by itself.',
      'Your ball counts every stroke. Play the hole out, then the next player goes.',
      'A score wrong? Fix it with the pen up here once you’re playing.',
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
} as const satisfies Record<string, HelpCopy>;
