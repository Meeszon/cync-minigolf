export const ROUND_COPY = {
  first: 'Who’s first?',
  firstCue: 'Place your ball in the white circle.',
  firstLabel: 'Who’s first? Place your ball in the white circle.',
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

export const FIX_COPY = {
  done: 'Done, keep these scores',
  cancel: 'Close without saving',
  failed: 'A fixed score did not save. Try again.',
  rail: (hole: number) => `Hole to fix: ${hole}`,
  now: 'Now',
  swipeBack: ['Swipe', 'back to fix an earlier hole.'],
  useSteppers: 'Fix a score with − and +.',
} as const;
