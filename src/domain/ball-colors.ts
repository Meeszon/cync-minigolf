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

const colorNamed = (colorName: string) =>
  ballColors.find((c) => c.name.toLowerCase() === colorName.toLowerCase());

export const isBallColor = (value: unknown): value is string =>
  typeof value === 'string' && colorNamed(value) !== undefined;

export function colorsOf(colorName: string): BallColor {
  return colorNamed(colorName) ?? ballColors[0];
}
