import { formatNumber, formatSigned, formatSignedDecimal } from '@/format/numbers';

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
    back: 'Back',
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
    /** The round service did not answer: joining, picking a ball, naming. */
    unreachable: "Couldn't reach the round. Check your connection and try again.",
  },

  /** The connection drops: the app keeps what it last had and says so quietly. */
  connection: {
    /** Under the round's header while the live connection is lost. */
    reconnecting: 'Reconnecting…',
    /** Read out once as the note comes and once as it goes. */
    reconnectingSaid: 'Reconnecting',
    backOnline: 'Back online',
    /** A fixed score sent while reconnecting. */
    fixNotSent: 'No connection. The fixed score was not saved.',
    /** Order's menu could not be fetched. */
    menuFailed: "Couldn't load the menu. Check your connection.",
    /** The venue's history could not be fetched. */
    statsFailed: "Couldn't load the stats. Check your connection.",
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

  /** Pick your ball, then Your name, on one screen. */
  pickBall: {
    title: { pick: 'Your ball', name: 'Your name', group: 'Your group' },
    heading: 'Pick your ball',
    line: 'Match your ball’s logo color.',
    balls: 'Balls in this round',
    confirm: 'This is my ball',
    continue: 'Continue',
    noPick: 'Tap the ball with the same logo color as yours.',
    noName: 'Type your name to go on.',
    alreadyHasBall: 'This phone already has a ball.',
    /** Tapping a ball another phone has; `holder` when they typed a name. */
    taken: (colorName: string, holder: string | null) =>
      `${holder ?? 'Someone else'} has the ${colorName.toLowerCase()} ball. Ask them to swap if it is yours.`,
    /** Another phone got the ball first; `colorName` when the ball is known. */
    justTaken: (colorName: string | null) =>
      `Someone just took ${colorName ? `the ${colorName.toLowerCase()} ball` : 'that ball'}. Check the logo color on yours.`,
    /** VoiceOver: a seat ball. */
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
    /** VoiceOver: the ball on Your name. */
    yourBall: (colorName: string, venue: string) =>
      `Your ball, with a ${colorName.toLowerCase()} ${venue} logo`,
    name: {
      title: 'What’s your name?',
      line: 'Your group sees it on the scoreboard.',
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

  /** The camera window that scans a receipt's QR. */
  camera: {
    picture: 'Camera picture, looking for a QR code',
    enable: 'Enable camera',
    enableAfterNo: 'Opens Settings, where the camera can be allowed',
  },

  /** The scorecard's VoiceOver words, in the round and on Results. */
  scores: {
    place: nth,
    /** Over the totals row. */
    total: 'Tot',
    oneLess: (name: string) => `One stroke less for ${name}`,
    oneMore: (name: string) => `One stroke more for ${name}`,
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

  order: {
    /** A total or a price with nothing to pay. */
    free: 'Free',
    done: 'Done',
    back: 'Back',
    preparing: 'Being prepared',
    table: (table: number) => `Table ${table}`,
    /** A line's count: "2×". */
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
      item: (name: string, detail: string, price: string, free: boolean) =>
        `${name}, ${detail}, ${free ? `free, was ${price}` : price}`,
      inOrder: (count: number) => plural(count, { other: '# in your order' }),
      add: (name: string) => `Add ${name}`,
      less: (name: string) => `One less ${name}`,
    },

    status: {
      menu: 'Drinks & snacks',
      toTable: (table: number) => `Brought to table ${table}.`,
      toHole: 'Brought straight to whichever hole you’re on.',
      scanTable: 'Scan the code on your table to order.',
      closed: 'Tab closed.',
      paid: (amount: string) => `Thanks! Paid ${amount}.`,
      open: 'Tab’s open.',
      soFar: (amount: string) => `${amount} so far. Pay at the end.`,
      tab: (amount: string) => `Your tab, ${amount} so far`,
      placed: 'Order’s in.',
      /** Follows "Being prepared". */
      bringOut: ', we’ll bring it out.',
      forTable: (table: number) => ` for table ${table}.`,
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
      opensTab: 'Opens a tab. Pay once, when you’re done.',
      scanTable: 'Scan your table',
      place: (tab: boolean, total: string) => `${tab ? 'Add to tab' : 'Open tab'} · ${total}`,
      placing: 'Placing your order',
    },

    sums: {
      subtotal: 'Subtotal',
      coupon: 'Coupon',
      tax: 'Sales tax',
      total: 'Total',
      paid: 'Paid',
      tabSoFar: 'Tab so far',
      soFarWithTax: 'So far, incl. tax',
      tip: (percent: number) => (percent === 0 ? 'Tip' : `Tip (${percent}%)`),
    },

    tile: {
      onTab: 'On your tab',
      openOn: 'Open a tab on',
      addCard: 'Add a card',
      onTabLabel: (card: string, after: string) => `On your tab, ${card}, ${after} with this order`,
      openOnLabel: (card: string | null) => `Open a tab on ${card ?? 'a card you add'}`,
      tabHint: 'Opens your tab',
      cardsHint: 'Opens your cards',
    },

    card: {
      brand: { visa: 'Visa', mastercard: 'Mastercard' },
      /** The Visa mark, set in type. */
      visaMark: 'VISA',
      label: (brand: string, last4: string) => `${brand} •••• ${last4}`,
      short: (brand: string, last4: string) => `${brand} ${last4}`,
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
      incomplete: 'Fill in all four fields first',
    },

    receipt: {
      title: 'Receipt',
      when: (time: string) => `Today, ${time}`,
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
      orders: (count: number, inRound: boolean) =>
        `${plural(count, { one: '# order', other: '# orders' })}${inRound ? ' this round' : ''}`,
      // OPEN: Receipt by email
      note: (card: string) => `${card} · receipt sent to your email`,
    },

    place: {
      bringTo: 'Bring it to',
      yourTable: 'Your table',
      hole: 'Where you’re playing',
      followBall: 'We follow your ball',
      atTable: 'At a table',
      scan: 'Scan the code on your table',
      rescan: 'Scan again to change table',
      here: 'We bring it to this table',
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
      /** The tab's hold stays when a payment fails, so these are about the payment. */
      payment: {
        declined: { title: 'Card declined.', line: 'Nothing was paid. Try another card.' },
        unreachable: { title: 'No connection.', line: 'Nothing was paid. Try again.' },
      },
      cardsHint: 'Opens your cards',
    },

    /** The round's coupon. */
    coupon: {
      prize: 'Free drink',
      any: 'Any drink, on the house',
      anyLabel: (prize: string) => `${prize}, any drink, on the house`,
      usedOn: (item: string) => `On your ${item}`,
      usedLabel: (prize: string, item: string) => `${prize}, on the house, used on your ${item}`,
      line: (prize: string) => `Coupon · ${prize}`,
    },
  },

  round: {
    hole: (hole: number) => `Hole ${hole}`,
    /** The centre of the nav. */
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
      /** The first word is bold. */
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
      sub: 'Order it now, or later from the Order tab.',
      order: 'Order your drink',
      keepPlaying: 'Keep playing',
      aceLine: (name: string, hole: number) => `${name} aced hole ${hole}`,
      said: (aceLine: string | null, coupon: boolean) =>
        `Hole in one!${aceLine ? ` ${aceLine}` : ''}${coupon ? '. A free drink, on the house.' : ''}`,
    },
  },

  results: {
    title: 'Results',
    back: 'Back',
    share: 'Share',
    headline: (outcome: { kind: 'winner'; name: string } | { kind: 'tie' }) =>
      outcome.kind === 'winner' ? `${outcome.name} takes it!` : 'It’s a tie!',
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
      /** The chart's axis: "−3", "Par", "+4". */
      axis: (vsPar: number) => formatSigned(vsPar, 'Par'),
      player: (name: string, place: number, total: number, vsPar: number) =>
        `${name} ${nth(place)} with ${strokes(total)}, ${vsPar === 0 ? 'on par' : `${Math.abs(vsPar)} ${vsPar < 0 ? 'under' : 'over'} par`}`,
      label: (players: string[]) =>
        `Strokes against par after every hole. Final: ${players.join('; ')}.`,
    },

    leaderboard: {
      /** A place in the field: "1st" to "3rd", then "#4". */
      place: (place: number) => (place <= 3 ? nth(place) : `#${formatNumber(place)}`),
      flag: (place: string, you: boolean) => `${you ? 'You · ' : ''}${place}`,
      intro: (days: number) => `Everyone here in the last ${days} days.`,
      axis: (size: number) =>
        `Total strokes · ${plural(size, { one: '# player', other: '# players' })}`,
      player: (name: string, total: number, place: string, size: number) =>
        `${name}: ${strokes(total)}, ${place} of ${formatNumber(size)}`,
      label: (size: number, days: number, players: string[]) =>
        `Total strokes of ${plural(size, { one: '# player', other: '# players' })} here in the last ${days} days. ${players.join('; ')}.`,
    },

    // OPEN: Help copy (the close warning), written by us, for the designer and venue to confirm.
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
    /** The venue's name on the card, by venue id. */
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
    /** Sent along with the card. */
    text: (headline: string, app: string, holes: number, rows: string[]) =>
      `\u{1F3C6} ${headline} (${app}, ${plural(holes, { one: '# hole', other: '# holes' })})\n${rows.join('\n')}`,
    textRow: (place: number, name: string, total: number) => `${place}. ${name} ${total}`,
  },

  returnBalls: {
    header: 'Return balls',
    title: 'Return your balls',
    line: (count: number) =>
      `Don’t forget to bring ${count === 2 ? 'both' : `all ${['zero', 'one', 'two', 'three', 'four', 'five', 'six'][count] ?? count}`} back to the front desk before you leave.`,
    ballsLabel: (count: number, colors: string[]) =>
      `${plural(count, { one: '# ball', other: '# balls' })} to hand in: ${colors.join(', ')}`,
  },

  /** Course stats. */
  stats: {
    title: 'Course stats',
    periods: { today: 'Today', week: 'Week', month: 'Month' },
    periodSwitch: 'Period',
    /** The course menu, for VoiceOver. */
    coursePicker: 'Courses',
    courseLine: (holes: number, par: number) =>
      `${plural(holes, { one: '# hole', other: '# holes' })} · par ${formatNumber(par)}`,
    courseSaid: (name: string, holes: number, par: number) =>
      `${name}, ${plural(holes, { one: '# hole', other: '# holes' })}, par ${formatNumber(par)}`,
    /** The title that opens the course picker. */
    changeCourse: (course: string) => `Course: ${course}. Change course`,
    /** The header's left button, which opens it too. */
    changeCourseShort: 'Change course',
    empty: {
      today: 'No rounds finished yet today.',
      week: 'No rounds finished this week.',
      month: 'No rounds finished this month.',
    },
    /** Under each number; the word follows the count. */
    labels: {
      rounds: (n: number) => plural(n, { one: 'round', other: 'rounds' }),
      average: 'avg vs par',
      holesInOne: (n: number) => plural(n, { one: 'ace', other: 'aces' }),
    },
    /** Shown for the average when nobody played. */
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
      /** What opening a stretch does. */
      showMore: (n: number) => `Shows the next ${formatNumber(n)}`,
    },
    you: '(you)',
    leaderboard: 'Leaderboard',
  },
};

/** Stats' vs par, in tenths for an average: "2.5 strokes under par". */
function statsVsPar(vsPar: number): string {
  if (vsPar === 0) return 'even par';
  const count = Math.abs(vsPar);
  const n = Number.isInteger(count) ? formatNumber(count) : formatSignedDecimal(count).slice(1);
  return `${plural(count, { one: `${n} stroke`, other: `${n} strokes` })} ${vsPar < 0 ? 'under' : 'over'} par`;
}

function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Every language's catalogue has this shape: a missing key or a wrong argument fails typecheck. */
export type Copy = typeof en;
