import { venueIds, venues } from '@/venue/venues';

import { momentColors } from './moment-colors';

describe('momentColors', () => {
  it('keeps CYNC’s dim and ticket inks as they were', () => {
    const { colors, gradients } = venues.cync.brand;
    expect(momentColors(colors, gradients.ground)).toEqual({
      momentDim: '#07160C',
      ticketInk: '#16201A',
      ticketMuted: '#5C6B61',
      ticketDash: '#9AA59E',
    });
  });

  it('takes the dim from the darkest ground tone and the ticket inks from the venue’s ink', () => {
    const fern = venues.par.courses![0];
    expect(momentColors(fern.colors, fern.gradients.ground)).toMatchObject({
      momentDim: '#0B3F29',
      ticketInk: '#166645',
    });
  });

  it.each(venueIds)('derives solid colours for %s and each of its courses', (id) => {
    const venue = venues[id];
    for (const look of [venue.brand, ...(venue.courses ?? [])]) {
      const derived = momentColors(look.colors, look.gradients.ground);
      Object.values(derived).forEach((c) => expect(c).toMatch(/^#[0-9A-F]{6}$/));
    }
  });
});
