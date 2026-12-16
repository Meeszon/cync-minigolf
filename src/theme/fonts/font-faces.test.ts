import { faceName, licensedFontFiles } from '../../../scripts/licensed-fonts';
import { googleFontFaces, licensedFontFaces, resolveFontFace } from './font-faces';

describe('resolveFontFace', () => {
  it('uses a free face as is', () => {
    expect(resolveFontFace('Unbounded_700Bold', {})).toEqual({
      family: 'Unbounded_700Bold',
      asset: googleFontFaces.Unbounded_700Bold,
    });
  });

  it('uses a licensed face when its file is linked', () => {
    expect(resolveFontFace('NewKansas-Bold', { 'NewKansas-Bold': 42 })).toEqual({
      family: 'NewKansas-Bold',
      asset: 42,
    });
  });

  it('falls back to the free stand-in when a licensed file is missing', () => {
    expect(resolveFontFace('NewKansas-Bold', {})).toEqual({
      family: 'Fraunces_700Bold',
      asset: googleFontFaces.Fraunces_700Bold,
    });
    expect(resolveFontFace('AreaNormal-Extrabold', {}).family).toBe('HankenGrotesk_800ExtraBold');
  });

  it("keeps a family's lighter licensed file before mixing in the stand-in", () => {
    const black = { 'AreaNormal-Black': 7 };
    expect(resolveFontFace('AreaNormal-Extrablack', black)).toEqual({
      family: 'AreaNormal-Black',
      asset: 7,
    });
    expect(resolveFontFace('AreaNormal-Extrablack', {}).family).toBe('HankenGrotesk_900Black');
  });
});

describe('licensed font files', () => {
  it('links exactly the licensed faces the app uses', () => {
    expect(licensedFontFiles.map(faceName).sort()).toEqual(Object.keys(licensedFontFaces).sort());
  });
});
