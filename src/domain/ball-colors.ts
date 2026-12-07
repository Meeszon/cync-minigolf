// The physical balls, so the same in every venue. `print`: the logo on the white ball, what the
// player picks it by. `fill`: the lighter dot colour in lists, the podium and the ripple.

export interface BallColor {
  name: string;
  print: string;
  fill: string;
}

export const ballColors: readonly BallColor[] = [
  { name: 'Blue', print: '#0B6FD8', fill: '#6EB0F5' },
  { name: 'Red', print: '#D7191C', fill: '#F28A84' },
  { name: 'Pink', print: '#E04FA0', fill: '#F28AB8' },
  { name: 'Purple', print: '#4B2496', fill: '#A890EC' },
  { name: 'Orange', print: '#EE6A00', fill: '#F5A66B' },
  { name: 'Green', print: '#00875A', fill: '#6FCFA3' },
];

/** Any case; the first ball's colours for an unknown name. */
export function colorsOf(colorName: string): BallColor {
  return ballColors.find((c) => c.name.toLowerCase() === colorName.toLowerCase()) ?? ballColors[0];
}
