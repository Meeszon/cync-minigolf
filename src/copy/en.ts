import { formatNumber, formatPercent, formatSigned, formatSignedDecimal } from '@/format/numbers';

import { isolated } from './isolate';
import { englishRules, pluralsOf } from './plural';

const { plural, ordinal } = pluralsOf(englishRules);

const nth = (n: number) => ordinal(n, { one: '#st', two: '#nd', few: '#rd', other: '#th' });

const strokes = (n: number) => plural(n, { one: '# stroke', other: '# strokes' });

const listed = (items: readonly string[]) =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

const said = (...parts: readonly (string | null | undefined)[]) => parts.filter(Boolean).join(', ');

const players = (n: number) => plural(n, { one: '# player', other: '# players' });

const freeDrinks = (n: number) => plural(n, { one: 'Free drink', other: '# free drinks' });
const moreFree = (n: number) =>
  plural(n, { one: '# more free drink', other: '# more free drinks' });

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
    back: 'Back',
    cancel: 'Cancel',
    delete: 'Delete',
    numberPad: 'Number pad',
    empty: 'empty',
    ordinal: nth,
    strokes,
  },

  error: {
    title: 'Something went wrong',
    line: 'Sorry about that. Give it another go.',
    retry: 'Try again',
    unreachable: "Couldn't reach the round. Check your connection and try again.",
  },

  connection: {
    reconnecting: 'Reconnecting…',
    reconnectingSaid: 'Reconnecting',
    backOnline: 'Back online',
    fixNotSent: 'No connection. The fixed score was not saved.',
    menuFailed: "Couldn't load the menu. Check your connection.",
    statsFailed: "Couldn't load the stats. Check your connection.",
    leaderboardFailed: "Couldn't load the leaderboard. Check your connection.",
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

  help: {
    join: {
      label: 'Join a round',
      lines: [
        'The code is on the receipt you got at the front desk. No receipt? Ask whoever paid, or the desk.',
        'Everyone can use the same receipt. You can also play with just one phone for the whole group.',
      ],
    },
    pickCourse: {
      label: 'Your course',
      lines: [
        'There’s more than one course here, and you play one per round. Pick the one your group wants to play.',
        'First time? Go for the one with the fewest skill dots. If you change your mind, tee off on the other one and the app follows.',
      ],
    },
    pickBall: {
      label: 'Your ball',
      lines: [
        'Everyone plays with their own ball from the front desk. No ball yet? Someone in your group may be holding them all, so share them out first.',
        'Then tap the one with the same logo color as yours. That’s how we know which strokes are yours.',
      ],
    },
    yourName: {
      label: 'Your name',
      lines: [
        'Type the name of whoever plays this ball. You can name the others on the next page.',
        'Other guests can see it on the venue’s leaderboards, so use a nickname if you like.',
      ],
    },
    yourGroup: {
      label: 'Your group',
      lines: [
        'Not everyone needs a phone. Type a name for anyone playing without one.',
        'Someone still joining? You don’t have to wait. They can scan the same receipt later, and names can change during the round.',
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
        'Order here and keep playing. We bring it to whichever hole you’re on.',
        'At a table? Scan the code on your table and we bring it there.',
      ],
    },
    stats: {
      label: 'Leaderboard',
      lines: ['This shows everyone’s scores from previous rounds played here.'],
    },
    returnBalls: {
      label: 'Return balls',
      lines: [
        'Bring every ball back to the front desk. They check them in.',
        'Once they have, your round is closed and this phone is ready for the next one.',
      ],
    },
  },

  group: {
    list: 'Players in this round',
    you: 'You',
    joinedTag: (named: boolean) => (named ? 'Joined' : 'Joining'),
    fieldLabel: seatLabel,
    tooShort: 'Use at least 2 letters.',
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

  join: {
    title: 'Join a round',
    line: 'Scan the QR on your receipt, or tap the boxes to type its code.',
    typingLine: 'Type the 4-digit code on your receipt.',
    code: 'Round code',
    codeToType: 'Round code. Tap to type it.',
    scanInstead: 'Scan the QR instead',
    wrongCode: "That code doesn't match a round. Check your receipt.",
    accepted: 'Code accepted. Joining the round.',
  },

  pickBall: {
    title: { pick: 'Your ball', name: 'Your name', group: 'Your group' },
    heading: 'Which is yours?',
    line: 'Match the logo color on your ball.',
    balls: 'Balls in this round',
    confirm: 'This is my ball',
    continue: 'Continue',
    noPick: 'Tap the ball with the same logo color as yours.',
    full: 'Every ball in this round is taken. Ask your group or the front desk.',
    noName: 'Type your name to go on.',
    alreadyHasBall: 'This phone already has a ball.',
    taken: (colorName: string, holder: string | null) =>
      `${holder ? isolated(holder) : 'Someone else'} has the ${colorName.toLowerCase()} ball. Ask them to swap if it is yours.`,
    justTaken: (colorName: string | null) =>
      `Someone just took ${colorName ? `the ${colorName.toLowerCase()} ball` : 'that ball'}. Check the logo color on yours.`,
    seat: (
      colorName: string,
      state: 'taken' | 'mine' | 'picked' | 'free',
      holder: string | null,
    ) => {
      const ball = `${colorName} ball`;
      if (state === 'taken') return holder ? `${ball}, taken by ${holder}` : `${ball}, taken`;
      if (state === 'mine') return `${ball}, yours`;
      return state === 'picked' ? `${ball}, picked` : ball;
    },
    yourBall: (colorName: string, venue: string) =>
      `Your ball, with a ${colorName.toLowerCase()} ${venue} logo`,
    name: {
      title: 'What’s your name?',
      line: 'This shows on the leaderboard.',
      placeholder: 'Your name',
    },
  },

  pickCourse: {
    title: 'Which course?',
    skill: 'Skill',
    holes: 'Holes',
    par: 'Par',
    said: ({
      name,
      skill,
      levels,
      holes,
      par,
    }: {
      name: string;
      skill: number;
      levels: number;
      holes: number;
      par: number;
    }) =>
      `${name}, skill ${formatNumber(skill)} of ${formatNumber(levels)}, ${formatNumber(holes)} holes · Par ${formatNumber(par)}`,
    play: (name: string) => `Play ${name}`,
  },

  camera: {
    picture: 'Camera picture, looking for a QR code',
    enable: 'Enable camera',
    enableAfterNo: 'Opens Settings, where the camera can be allowed',
    blocked: 'Allow the camera in your browser to scan.',
  },

  scores: {
    place: nth,
    total: 'Tot',
    oneLess: (name: string) => `One stroke less for ${name}`,
    oneMore: (name: string) => `One stroke more for ${name}`,
    vsPar: (diff: number) => formatSigned(diff, 'E'),
    vsParSaid,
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
      state: 'empty' | 'skipped' | 'playing' | 'done';
      strokes: number | null;
      vsPar: number | null;
    }) => {
      if (state === 'empty') return `${name} not played`;
      if (state === 'skipped') return `${name} skipped`;
      if (state === 'playing') return `${name} ${count} so far`;
      if (vsPar !== null) return `${name} ${vsParSaid(vsPar)}`;
      return `${name} ${count}`;
    },
    skipped: '–',
    row: (hole: number, current: boolean, cells: string[]) =>
      `Hole ${hole}${current ? ', being played' : ''}: ${cells.join(', ')}`,
    grid: (holes: number, current: number | null) =>
      current === null ? `Scorecard, ${holes} holes` : `Scorecard, hole ${current} of ${holes}`,
  },

  order: {
    free: 'Free',
    done: 'Done',
    back: 'Back',
    preparing: 'Being prepared',
    table: (table: number) => `Table ${table}`,
    times: (count: number) => plural(count, { other: '#×' }),

    header: {
      menu: 'Order',
      yourOrder: 'Your order',
      back: 'Back to the menu',
      where: (place: string) => `Where we bring it: ${place}. Change`,
      atTable: (table: number) => `table ${table}`,
      atHole: 'where you’re playing',
      nowhere: 'not set yet',
    },

    menu: {
      tabs: 'Menu',
      empty: 'Nothing on the menu right now.',
      item: (name: string, detail: string, price: string, was: string | null) =>
        said(name, detail, price, was && `was ${was}`),
      inOrder: (count: number) => plural(count, { other: '# in your order' }),
      add: (name: string) => `Add ${name}`,
      most: (count: number) => plural(count, { other: '# is the most you can order' }),
      less: (name: string) => `One less ${name}`,
    },

    status: {
      menu: 'Drinks & snacks',
      toTable: (table: number) => `Brought to table ${table}.`,
      toHole: 'Brought straight to whichever hole you’re on.',
      scanTable: 'Scan the code on your table to order.',
      closed: 'Tab closed.',
      paid: (amount: string) => `Thank you! Paid ${amount}.`,
      paidNothing: 'Thank you! Nothing to pay.',
      open: 'Tab’s open.',
      soFar: (amount: string) => `${amount} so far. Pay at the end.`,
      nothingSoFar: 'Nothing to pay so far.',
      tab: (amount: string) => `Your tab, ${amount} so far`,
      freeTab: 'Your tab, nothing to pay so far',
      placed: 'Order’s in.',
      bringOut: ', we’ll bring it out.',
      forTable: (table: number) => `\u00a0for table ${table}.`,
      receipt: (count: number, amount: string) =>
        `Receipt, ${plural(count, { one: '# item', other: '# items' })}, ${amount}`,
    },

    pill: {
      addToTab: 'Add to tab',
      view: 'View order',
      label: (action: string, count: number, amount: string) =>
        `${action}, ${plural(count, { one: '# item', other: '# items' })}, ${amount}`,
    },

    yourOrder: {
      count: (count: number, name: string) => plural(count, { other: `# ${name}` }),
      line: (count: number, name: string, price: string, was: string | null) =>
        said(plural(count, { other: `# ${name}` }), price, was && `was ${was}`),
      scanTable: 'Scan your table',
      place: (tab: boolean, total: string) => `${tab ? 'Add to tab' : 'Open tab'} · ${total}`,
      placing: 'Placing your order',
    },

    sums: {
      subtotal: 'Subtotal',
      coupon: (count: number) => plural(count, { one: 'Coupon', other: 'Coupons' }),
      tax: 'Sales tax',
      total: 'Total',
      paid: 'Paid',
      tabSoFar: 'Tab so far',
      soFarWithTax: 'So far, incl. tax',
      tip: (percent: number) => (percent === 0 ? 'Tip' : `Tip (${percent}%)`),
    },

    tile: {
      onTab: 'On your tab',
      openOn: 'Open tab on',
      addCard: 'Add a card',
      onTabLabel: (card: string, after: string) => `On your tab, ${card}, ${after} with this order`,
      openOnLabel: (card: string | null) => `Open tab on ${card ?? 'a card you add'}`,
      tabHint: 'Opens your tab',
      cardsHint: 'Opens your cards',
    },

    card: {
      brand: { visa: 'Visa', mastercard: 'Mastercard' },
      visaMark: 'VISA',
      label: (brand: string, last4: string) => `${brand} •••• ${last4}`,
      ending: (last4: string) => `•••• ${last4}`,
    },

    cards: {
      payWith: 'Pay with',
      openOn: 'Open a tab on',
      expires: (date: string) => `Expires ${date}`,
      add: 'Add a card',
    },

    cardForm: {
      title: 'Add a card',
      number: 'Card number',
      expiry: 'MM/YY',
      expiryLabel: 'Expiry, month and year',
      cvc: 'CVC',
      cvcLabel: 'Security code',
      zip: 'ZIP code',
      kept: 'Kept for this visit only.',
      add: 'Add card',
      adding: 'Adding your card',
      incomplete: 'Fill in all four fields first',
      wrongExpiry: 'Check the expiry date first',
    },

    receipt: {
      title: 'Receipt',
      today: (time: string) => `Today, ${time}`,
      onDay: (day: string, time: string) => `${day}, ${time}`,
      atTable: (time: string, table: string) => `${time} · ${table}`,
      onTab: (card: string) => `On your tab · ${card}`,
    },

    tab: {
      title: 'Your tab',
      on: (card: string) => `On ${card}`,
      delivered: 'Delivered',
      close: 'Close tab',
      keep: 'Keep ordering',
    },

    closing: {
      title: 'Close tab',
      line: 'Tip once, for everything on the tab',
      tip: 'Tip',
      noTip: 'No tip',
      percent: (percent: number) => `${percent}%`,
      chip: (label: string, amount: string) => `${label}, ${amount}`,
      pay: (total: string) => `Pay ${total}`,
      paying: 'Paying',
    },

    closed: {
      title: 'Tab closed',
      orders: (count: number) => plural(count, { one: '# order', other: '# orders' }),
      // OPEN: Receipt by email
      note: (card: string) => `${card} · receipt sent to your email`,
    },

    place: {
      bringTo: 'Bring it to',
      yourTable: 'Your table',
      hole: 'Where you’re playing',
      theCourse: 'The course',
      followBall: 'We follow your ball',
      atTable: 'At a table',
      scan: 'Scan the code on your table',
      rescan: 'Scan again to change table',
      here: 'We bring it to this table',
      notSet: 'Not set yet',
      change: (place: string) => `Bring it to: ${place}. Change`,
    },

    scanner: {
      title: 'Your table',
      looking: 'Point at the code on your table.',
      notTable: 'That’s not a table code.',
      found: 'We’ll bring your order here.',
    },

    refused: {
      order: {
        declined: { title: 'Card declined.', line: 'Nothing was held. Try another card.' },
        couponUsed: { title: 'Coupon already used.', line: 'Someone in your group got it first.' },
        unreachable: { title: 'No connection.', line: 'Nothing was held. Try again.' },
      },
      payment: {
        declined: { title: 'Card declined.', line: 'Nothing was paid. Try another card.' },
        unreachable: { title: 'No connection.', line: 'Nothing was paid. Try again.' },
      },
      card: {
        declined: { title: 'Card declined.', line: 'Check the details or try another card.' },
        unreachable: { title: 'No connection.', line: 'Your card wasn’t added. Try again.' },
      },
      cardsHint: 'Opens your cards',
    },

    coupon: {
      prize: freeDrinks,
      any: (count: number) =>
        plural(count, { one: 'Any drink, on the house', other: 'Any drinks, on the house' }),
      anyLabel: (count: number) =>
        plural(count, {
          one: 'Free drink, any drink, on the house',
          other: '# free drinks, any drinks, on the house',
        }),
      usedOn: (items: readonly string[], more: number) =>
        `On your ${listed(items)}${more > 0 ? ` · ${moreFree(more)}` : ''}`,
      usedLabel: (count: number, items: readonly string[], more: number) =>
        `${freeDrinks(count)}, on the house, used on your ${listed(items)}${more > 0 ? `, ${moreFree(more)}` : ''}`,
      line: (count: number) =>
        plural(count, { one: 'Coupon · Free drink', other: 'Coupons · # free drinks' }),
    },
  },

  round: {
    hole: (hole: number) => `Hole ${hole}`,
    holeOf: (hole: number, holes: number, started: boolean) =>
      `${started ? 'Hole' : 'Round not started, hole'} ${hole} of ${holes}`,
    holeTitle: (hole: number, open: boolean) =>
      open ? `Hole ${hole}, close the hole picker` : `Hole ${hole}, pick a hole to fix`,
    backToHole: (hole: number) => `Back to hole ${hole}`,
    group: 'Your group',
    fixScore: 'Fix a score',
    scores: 'Scores',
    vsPar: 'vs par',
    vsParButton: 'Show scores against par',
    rowHint: 'Opens this hole to fix a score',
    playingCourse: (course: string) => `Playing ${course} now`,

    first: 'Who’s first?',
    firstCue: 'Place your ball in the white circle.',
    firstLabel: 'Who’s first? Place your ball in the white circle.',
    teeCue: 'Place your ball',
    liveBall: (name: string, onTee: boolean, count: number, hole: number) =>
      onTee
        ? `${name} to putt, ${strokes(count)} on hole ${hole}`
        : `${name} is up: place the ball in the white circle`,

    players: 'Players',
    strokes: 'Strokes',
    playersLabel: (hole: number, started: boolean) =>
      started ? `Players on hole ${hole}` : 'Players, round not started',
    row: {
      label: (name: string, value: string, note: string | null) =>
        `${name}, ${value}${note ? `, ${note} on this hole` : ''}`,
      notStarted: 'not started',
      toTee: 'up next, to put the ball on the tee',
      putting: (count: number) => `putting now, ${strokes(count)}`,
      played: (count: number, holeInOne: boolean) =>
        `${holeInOne ? 'hole in one, ' : ''}${strokes(count)} this hole`,
      toPlay: 'still to play this hole',
    },

    // OPEN: Instruction video.
    instruction: {
      title: 'Place your ball',
      line: 'Place your golf ball in the white circle to start the round. Then just play.',
      video: 'A hand places a golf ball inside the white circle on the tee',
      standIn: 'Video stand-in',
    },

    fix: {
      done: 'Done, keep these scores',
      cancel: 'Close without saving',
      failed: 'A fixed score did not save. Try again.',
      rail: (hole: number) => `Hole to fix: ${hole}`,
      now: 'Now',
      swipeBack: { lead: 'Swipe', rest: 'back to fix an earlier hole.' },
      useSteppers: 'Fix a score with − and +.',
      cell: ({
        name,
        hole,
        strokes: count,
        editable,
        changed,
      }: {
        name: string;
        hole: number;
        strokes: number | null;
        editable: boolean;
        changed: boolean;
      }) =>
        `${name}, hole ${hole}: ${count !== null ? strokes(count) : editable ? 'no strokes' : 'still to play'}${changed ? ', changed' : ''}`,
    },

    holeInOne: {
      title: 'Hole in one!',
      sub: 'Order it now, or save it for later in the Order tab.',
      order: 'Order your drink',
      keepPlaying: 'Keep playing',
      aceLine: (name: string, hole: number) => `${isolated(name)} aced hole ${hole}`,
      said: (aceLine: string | null, coupon: boolean) =>
        `Hole in one!${aceLine ? ` ${aceLine}` : ''}${coupon ? '. A free drink, on the house.' : ''}`,
    },
  },

  results: {
    title: 'Results',
    back: 'Back',
    share: 'Share',
    headline: (outcome: { kind: 'winner'; name: string } | { kind: 'tie' }) =>
      outcome.kind === 'winner' ? `${isolated(outcome.name)} takes it!` : 'It’s a tie!',
    steps: ['The podium', 'Against par', 'The leaderboard'],
    replayStep: (step: string) => `${step}, replay`,
    next: ['Next: against par', 'Next: the leaderboard', 'Home'],
    fullScorecard: 'See full scorecard',
    scorecard: { title: 'Scores', close: 'Close the scorecard' },

    podium: {
      label: 'Podium',
      replay: 'Replay the podium',
      rest: 'Rest of the group',
      said: (name: string, place: number, total: number) =>
        `${name}, place ${place}, ${strokes(total)}`,
      restSaid: (place: number, name: string, total: number) =>
        `${place}, ${name}, ${strokes(total)}`,
    },

    race: {
      axis: (vsPar: number) => formatSigned(vsPar, 'Par'),
      player: (name: string, place: number, total: number, vsPar: number) =>
        `${name} ${nth(place)} with ${strokes(total)}, ${vsPar === 0 ? 'on par' : `${Math.abs(vsPar)} ${vsPar < 0 ? 'under' : 'over'} par`}`,
      label: (players: string[]) =>
        `Strokes against par after every hole. Final: ${players.join('; ')}.`,
    },

    leaderboard: {
      place: (place: number) => (place <= 3 ? nth(place) : `#${formatNumber(place)}`),
      flag: (place: string, you: boolean) => `${you ? 'You · ' : ''}${place}`,
      result: (name: string | null, percent: number) =>
        `${name ? isolated(name) : 'You'} beat\u00A0${formatPercent(percent)}`,
      ofPlayers: (days: number) => `of players here in the last ${days} days`,
      everyone: players,
      period: (days: number) => `Here, in the last ${days} days`,
      firstGroup: 'First group here',
      firstIn: (days: number) => `in the last ${days} days`,
      worse: 'More strokes',
      better: 'Fewer strokes',
      player: (name: string, total: number, place: string, size: number) =>
        `${name}: ${strokes(total)}, ${place} of ${formatNumber(size)}`,
      label: (size: number, days: number, said: string[]) =>
        `Total strokes of ${players(size)} here in the last ${days} days. Fewer is better. ${said.join('; ')}.`,
    },

    close: {
      title: 'Close results?',
      gone: 'You won’t be able to open these results again.',
      ballsNext: 'Next, bring your balls back to the front desk.',
      close: 'Close results',
      stay: 'Stay',
    },
  },

  share: {
    title: 'Share',
    save: 'Save to Photos',
    saved: 'Saved to Photos',
    send: 'Send to group',
    addPhoto: 'Add a photo',
    pickerMessage: 'Add a photo to your scorecard',
    takePhoto: 'Take photo',
    choosePhoto: 'Choose from library',
    noPhotosAccess: 'Allow Photos in Settings to save the card',
    noCameraAccess: 'Allow the camera in Settings to take a photo',
    failed: 'That didn’t work. Try again.',
    cards: ['Totals', 'Every hole', 'With photo'],
    cardSaid: (card: string, index: number, count: number) => `${card}, ${index} of ${count}`,
    dot: (index: number, count: number) => `Card ${index} of ${count}`,
    brand: { cync: 'CYNC MINIGOLF', par: 'MINIGOLF', tapins: 'TAP INS', sandvalley: 'SAND VALLEY' },
    date: (d: Date) =>
      `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}, ${
        ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
          d.getMonth()
        ]
      } ${d.getDate()}`,
    totalsLine: (holes: number, players: number) =>
      `${plural(holes, { one: '# hole', other: '# holes' })} · ${plural(players, { one: '# player', other: '# players' })}`,
    photoLine: (date: string, holes: number) =>
      `${date} · ${plural(holes, { one: '# hole', other: '# holes' })}`,
    everyHole: 'Every hole',
    grid: { hole: 'Hole', out: 'Out', total: 'Tot' },
    text: (headline: string, app: string, holes: number, rows: string[]) =>
      `\u{1F3C6} ${headline} (${app}, ${plural(holes, { one: '# hole', other: '# holes' })})\n${rows.join('\n')}`,
    textRow: (place: number, name: string, total: number) => `${place}. ${isolated(name)} ${total}`,
  },

  returnBalls: {
    header: 'Return balls',
    title: 'Return your balls',
    line: (count: number) =>
      `Don’t forget to bring ${count === 2 ? 'both' : `all ${['zero', 'one', 'two', 'three', 'four', 'five', 'six'][count] ?? count}`} back to the front desk before you leave.`,
    ballsLabel: (count: number, colors: string[]) =>
      `${plural(count, { one: '# ball', other: '# balls' })} to hand in: ${colors.join(', ')}`,
    dayPass: {
      title: 'Done for today?',
      line: 'Your day pass covers more rounds. When you’re done, bring every ball back to the front desk.',
      playAnother: 'Play another round',
    },
  },

  stats: {
    title: 'Leaderboard',
    periods: { today: 'Today', week: 'Week', month: 'Month' },
    periodSwitch: 'Period',
    coursePicker: 'Courses',
    courseLine: (holes: number, par: number) =>
      `${plural(holes, { one: '# hole', other: '# holes' })} · par ${formatNumber(par)}`,
    courseSaid: (name: string, holes: number, par: number) =>
      `${name}, ${plural(holes, { one: '# hole', other: '# holes' })}, par ${formatNumber(par)}`,
    changeCourse: (course: string) => `Course: ${course}. Change course`,
    changeCourseShort: 'Change course',
    empty: {
      today: 'No rounds finished yet today.',
      week: 'No rounds finished this week.',
      month: 'No rounds finished this month.',
    },
    labels: {
      rounds: (n: number) => plural(n, { one: 'round', other: 'rounds' }),
      average: 'avg vs par',
      holesInOne: (n: number) => plural(n, { one: 'ace', other: 'aces' }),
    },
    noAverage: '–',
    said: {
      rounds: (n: number) => plural(n, { one: '# round', other: '# rounds' }),
      average: (vsPar: number | null) =>
        vsPar === null ? 'No average score yet' : `${capitalised(statsVsPar(vsPar))} on average`,
      holesInOne: (n: number) => plural(n, { one: '# ace', other: '# aces' }),
      row: (row: { place: string; tied: boolean; name: string; vsPar: number; group: boolean }) =>
        [
          `Place ${row.place}`,
          ...(row.tied ? ['tied'] : []),
          row.name,
          statsVsPar(row.vsPar),
          ...(row.group ? ['your group'] : []),
        ].join(', '),
      more: (n: number) => plural(n, { one: '# more player', other: '# more players' }),
      showMore: (n: number) => `Shows the next ${formatNumber(n)}`,
    },
    you: '(you)',
    leaderboard: 'Leaderboard',
  },
};

function statsVsPar(vsPar: number): string {
  if (vsPar === 0) return 'even par';
  const count = Math.abs(vsPar);
  const n = Number.isInteger(count) ? formatNumber(count) : formatSignedDecimal(count).slice(1);
  return `${plural(count, { one: `${n} stroke`, other: `${n} strokes` })} ${vsPar < 0 ? 'under' : 'over'} par`;
}

function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export type Copy = typeof en;
