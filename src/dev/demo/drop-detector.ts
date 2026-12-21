export const SILENCE_MS = 3000;

export function createDropDetector() {
  let heardAt: number | null = null;
  return {
    heard(now: number) {
      heardAt = now;
    },
    dropped(now: number): boolean {
      if (heardAt === null || now - heardAt < SILENCE_MS) return false;
      heardAt = null;
      return true;
    },
  };
}
