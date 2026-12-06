import { venues } from '@/venue/venues';

import { glyphFace } from './glyphs';

jest.mock('@shopify/react-native-skia', () => ({ Skia: {} }));

describe('glyphFace', () => {
  it("prints the number in the venue's display font", () => {
    expect(glyphFace(venues.cync).family).toBe('Unbounded_800ExtraBold');
    expect(glyphFace(venues.par).family).toBe('Unbounded_800ExtraBold');
    // New Kansas Bold, or its stand-in when the licensed file is not linked (as in Jest).
    expect(['NewKansas-Bold', 'Fraunces_700Bold']).toContain(glyphFace(venues.tapins).family);
  });
});
