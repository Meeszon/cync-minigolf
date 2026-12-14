export const ROUND_COPY = {
  first: 'Who’s first?',
  firstCue: 'Place your ball in the white circle.',
  firstLabel: 'Who’s first? Place your ball in the white circle.',
  cue: 'To putt',
  teeCue: 'Place your ball',
  players: 'Players',
  strokes: 'Strokes',
  group: 'Your group',
  fixScore: 'Fix a score',
  scores: 'Scores',
  vsPar: 'vs par',
  vsParButton: 'Show scores against par',
  holeTitle: (hole: number, open: boolean) =>
    open ? `Hole ${hole}, close the hole picker` : `Hole ${hole}, pick a hole to fix`,
  backToHole: (hole: number) => `Back to hole ${hole}`,
  rowHint: 'Opens this hole to fix a score',
  playingCourse: (course: string) => `Playing ${course} now`,
} as const;
