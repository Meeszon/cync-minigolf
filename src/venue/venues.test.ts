import type { Gradient } from './types';
import { venueIds, venues } from './venues';

const colorPattern = /^(#[0-9A-F]{6}|rgba\(\d{1,3},\d{1,3},\d{1,3},(0|1|0?\.\d+)\))$/;

function expectValidGradient(gradient: Gradient) {
  expect(gradient.colors.length).toBeGreaterThanOrEqual(2);
  expect(gradient.positions).toHaveLength(gradient.colors.length);
  gradient.colors.forEach((color) => expect(color).toMatch(colorPattern));
  expect(gradient.positions[0]).toBe(0);
  expect(gradient.positions.at(-1)).toBe(1);
  gradient.positions.slice(1).forEach((position, i) => {
    expect(position).toBeGreaterThan(gradient.positions[i]);
  });
}

describe.each(venueIds)('the %s config', (id) => {
  it('is filed under its own id, with valid colours and gradients, its courses’ too', () => {
    const venue = venues[id];
    expect(venue.id).toBe(id);
    for (const look of [venue.brand, ...(venue.courses ?? [])]) {
      Object.values(look.colors).forEach((color) => expect(color).toMatch(colorPattern));
      expectValidGradient(look.gradients.ground);
      expectValidGradient(look.gradients.sheet);
    }
  });
});
