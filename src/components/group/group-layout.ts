/** Offsets from the bottom of the header row. */
export const GROUP_LAYOUT = {
  titleTop: 32,
} as const;

/** Your group's entrance, in ms after Continue, timed to the ball rolling into your seat. */
export const GROUP_IN = {
  heading: 450,
  rows: 520,
  stagger: [0, 40, 70, 90, 105, 115],
  yourCard: 660,
  yourName: 720,
  yourTag: 820,
  yourTagDuration: 200,
} as const;
