import { createDropDetector, SILENCE_MS } from './drop-detector';

describe('the drop detector', () => {
  it('stays quiet until the console has been heard', () => {
    const detector = createDropDetector();
    expect(detector.dropped(60_000)).toBe(false);
  });

  it('drops once after 3 s of silence, and again only after the console is heard again', () => {
    const detector = createDropDetector();
    detector.heard(1000);
    expect(detector.dropped(1000 + SILENCE_MS - 1)).toBe(false);
    expect(detector.dropped(1000 + SILENCE_MS)).toBe(true);
    expect(detector.dropped(1000 + SILENCE_MS * 4)).toBe(false);
    detector.heard(20_000);
    expect(detector.dropped(20_000 + SILENCE_MS)).toBe(true);
  });
});
