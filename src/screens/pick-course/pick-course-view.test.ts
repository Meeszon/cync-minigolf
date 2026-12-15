import { venues } from '@/venue/venues';

import { pickCourseFrame } from './pick-course-layout';
import {
  courseAt,
  courseSaid,
  dotLook,
  groundOpacity,
  islandLook,
  playLabel,
  textLook,
} from './pick-course-view';

const [fern, slate] = venues.par.courses ?? [];

describe('Pick your course motion', () => {
  it('shows the centred island whole and the next one small, nudged in and dimmed', () => {
    expect(islandLook(0, 0, false, 80)).toEqual({ opacity: 1, translateX: -0, scale: 1 });
    expect(islandLook(1, 0, false, 80)).toEqual({ opacity: 0.6, translateX: -80, scale: 0.5 });
    expect(islandLook(0, 1, false, 80)).toEqual({ opacity: 0.6, translateX: 80, scale: 0.5 });
  });

  it('follows the scroll half way', () => {
    expect(islandLook(1, 0.5, false, 80)).toEqual({ opacity: 0.8, translateX: -40, scale: 0.75 });
    expect(textLook(0, 0.5, false)).toEqual({ opacity: 0, translateX: 14 });
    expect(textLook(0, 0.25, false)).toEqual({ opacity: 0.5, translateX: 7 });
    expect(dotLook(0, 0.5)).toEqual({ width: 15, opacity: 0.7 });
    expect(groundOpacity(1, 0.5)).toBe(0.5);
    expect(groundOpacity(0, 0.5)).toBe(1);
  });

  it('only fades under Reduce Motion', () => {
    expect(islandLook(1, 0.5, true, 80)).toEqual({ opacity: 0.8, translateX: 0, scale: 1 });
    expect(textLook(0, 0.25, true)).toEqual({ opacity: 0.5, translateX: 0 });
  });

  it('names the course nearest the centre, within the courses', () => {
    expect(courseAt(0.49, 2)).toBe(0);
    expect(courseAt(0.51, 2)).toBe(1);
    expect(courseAt(-0.3, 2)).toBe(0);
    expect(courseAt(1.4, 2)).toBe(1);
  });

  it('reads each course out and labels its button', () => {
    expect(courseSaid(fern)).toBe('Fern, skill 2 of 3, 18 holes · Par 50');
    expect(courseSaid(slate)).toBe('Slate, skill 3 of 3, 18 holes · Par 56');
    expect(playLabel(slate)).toBe('Play Slate');
  });
});

describe('Pick your course layout', () => {
  it('is the board on a 390 × 844 phone', () => {
    // Header bottom 98, button top 738.
    expect(pickCourseFrame(98, 738)).toEqual({
      titleTop: 130,
      carouselTop: 228,
      carouselHeight: 332,
      islandHeight: 292,
      dotsTop: 576,
      tilesTop: 616,
    });
  });

  it('fits the 13 mini by closing the gap to the button, then shrinking the islands', () => {
    // Header bottom 50 + 7 + 44, button top 812 − 34 − 16 − 56.
    const frame = pickCourseFrame(101, 706);
    expect(frame.carouselHeight).toBe(323);
    expect(frame.islandHeight).toBe(283);
    expect(frame.tilesTop + 72).toBe(706 - 24);
  });
});
