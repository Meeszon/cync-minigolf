import { googleFontFaces, licensedFontFaces } from '@/theme/fonts/font-faces';

import type { FontWeight, Gradient, TextRole } from './types';
import { DEFAULT_VENUE_ID, venueIds, venues } from './venues';

const weights: FontWeight[] = [400, 500, 600, 700];
const roles: TextRole[] = ['display', 'label', 'body'];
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

describe('venue configs', () => {
  it('has a config for every venue id, and nothing else', () => {
    expect(Object.keys(venues).sort()).toEqual([...venueIds].sort());
    expect(venueIds).toContain(DEFAULT_VENUE_ID);
  });

  describe.each(venueIds)('%s', (id) => {
    const venue = venues[id];

    it('is filed under its own id and has names', () => {
      expect(venue.id).toBe(id);
      expect(venue.name.trim()).not.toBe('');
      expect(venue.brand.appName.trim()).not.toBe('');
    });

    it('has valid colours', () => {
      Object.values(venue.brand.colors).forEach((color) => expect(color).toMatch(colorPattern));
    });

    it('has valid gradients', () => {
      expectValidGradient(venue.brand.gradients.ground);
      expectValidGradient(venue.brand.gradients.sheet);
    });

    it.each(roles)('has a known font face for every weight of its %s type', (role) => {
      const typeface = venue.brand.type[role];
      weights.forEach((weight) => {
        const face = typeface.faces[weight];
        expect(face in googleFontFaces || face in licensedFontFaces).toBe(true);
      });
      expect(Number.isFinite(typeface.tracking)).toBe(true);
      expect(Number.isFinite(typeface.capsTracking)).toBe(true);
    });

    it('has valid colours and gradients for each course', () => {
      for (const course of venue.courses ?? []) {
        expect(Object.keys(course.colors).sort()).toEqual(Object.keys(venue.brand.colors).sort());
        Object.values(course.colors).forEach((color) => expect(color).toMatch(colorPattern));
        expectValidGradient(course.gradients.ground);
        expectValidGradient(course.gradients.sheet);
        expect(course.island).toBeDefined();
      }
    });

    it('has a logo with a size', () => {
      expect(venue.brand.logo.source).toBeDefined();
      expect(venue.brand.logo.width).toBeGreaterThan(0);
      expect(venue.brand.logo.height).toBeGreaterThan(0);
    });

    it('has a stroke cap of 9', () => {
      expect(venue.rules.strokeCap).toBe(9);
    });

    it('has a sales tax in percent', () => {
      expect(venue.rules.salesTaxPercent).toBeGreaterThanOrEqual(0);
      expect(venue.rules.salesTaxPercent).toBeLessThan(20);
    });

    it('sets every feature flag', () => {
      expect(venue.features).toEqual({
        order: expect.any(Boolean),
        coupon: expect.any(Boolean),
        stats: expect.any(Boolean),
      });
    });
  });

  it('gives every venue its own ground', () => {
    const grounds = venueIds.map((id) => venues[id].brand.gradients.ground.colors.join());
    expect(new Set(grounds).size).toBe(venueIds.length);
  });
});
