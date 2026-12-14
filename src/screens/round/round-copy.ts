export const ROUND_COPY = {
  wait: 'Place your golf ball in the\nwhite circle to start the round.',
  cue: 'To putt',
  teeCue: 'Place your ball',
  players: 'Players',
  strokes: 'Strokes',
  group: 'Your group',
  fixScore: 'Fix a score',
  info: 'Watch how it works',
  scores: 'Scores',
  vsPar: 'vs par',
  vsParButton: 'Show scores against par',
  holeTitle: (hole: number, open: boolean) =>
    open ? `Hole ${hole}, close the hole picker` : `Hole ${hole}, pick a hole to fix`,
  backToHole: (hole: number) => `Back to hole ${hole}`,
  rowHint: 'Opens this hole to fix a score',
} as const;
