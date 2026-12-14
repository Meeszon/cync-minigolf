export const FIX_COPY = {
  done: 'Done, keep these scores',
  cancel: 'Close without saving',
  failed: 'A fixed score did not save. Try again.',
  rail: (hole: number) => `Hole to fix: ${hole}`,
  now: 'Now',
  swipeBack: ['Swipe', 'back to fix an earlier hole.'],
  useSteppers: 'Fix a score with − and +.',
} as const;
