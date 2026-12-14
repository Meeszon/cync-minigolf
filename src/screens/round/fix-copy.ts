export const FIX_COPY = {
  done: 'Done, keep these scores',
  failed: 'A fixed score did not save. Try again.',
  rail: (hole: number) => `Hole to fix: ${hole}`,
  now: 'Now',
  playing: 'Playing now.',
  swipeBack: 'Swipe back to fix an earlier hole.',
  useSteppers: 'Fix a score with − and +.',
  putBack: ['Tap', 'to put a score back.'],
  back: (name: string, to: string | null) => `Undo ${name}’s fix, back to ${to ?? 'no score'}`,
} as const;
