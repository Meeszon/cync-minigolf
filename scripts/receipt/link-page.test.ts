import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { licensedFontFaces } from '../../src/theme/fonts/font-faces';
import { hasCourses } from '../../src/venue/course';
import { venues } from '../../src/venue/venues';
import { DEMO_VENUES } from './demo-venues';
import { fillLinkPage } from './link-page';
import { facesOf, fontPath, licensedLinkTypes, linkTypes } from './link-type';

const html = readFileSync(join(__dirname, '../../public/join-link.html'), 'utf8');
const links = {
  clip: 'exp://laptop/--/j/{code}',
  web: 'http://laptop',
  query: '?console=a&b',
  licensedFaces: [],
};

const typeOf = (page: string) =>
  page.match(/<style id="venue-type">([\s\S]*?)<\/style>/)?.[1].replace(/\s+/g, '');

it.each(DEMO_VENUES)("fills the static page with the links and %s's look", (venue) => {
  const page = fillLinkPage(html, { ...links, venue });
  const { brand } = venues[venue];
  expect(page).toContain('name="app-clip-url" content="exp://laptop/--/j/{code}"');
  expect(page).toContain('name="link-query" content="?console=a&amp;b"');
  expect(page).toContain(`name="course-picker" content="${hasCourses(venues[venue])}"`);
  expect(page).toContain(`name="theme-color" content="${brand.gradients.ground.colors[0]}"`);
  expect(page).toContain(`&quot;ink&quot;:&quot;${brand.colors.ink}&quot;`);
  const images = [...page.matchAll(/\/(intro-(?:pick|count)-[a-z]+\.webp)/g)].map(
    ([, file]) => file,
  );
  expect(images).toEqual([`intro-pick-${venue}.webp`, `intro-count-${venue}.webp`]);
});

it.each(Object.keys(venues))("has %s's own pictures in public", (venue) => {
  for (const part of ['pick', 'count']) {
    expect(existsSync(join(__dirname, `../../public/intro-${part}-${venue}.webp`))).toBe(true);
  }
});

it('leaves the look to the static page without a venue', () => {
  const page = fillLinkPage(html, { ...links, venue: null });
  expect(page).toContain('name="venue-look" content=""');
  expect(page).toContain('name="course-picker" content=""');
});

it.each(Object.values(venues))(
  "sets $name's page in the faces the app uses there",
  ({ id, brand }) => {
    const appFaces = (role: 'display' | 'label' | 'body') => Object.values(brand.type[role].faces);
    const standIn = (face: string) =>
      face in licensedFontFaces ? licensedFontFaces[face as keyof typeof licensedFontFaces] : face;
    const roles = { title: 'display', line: 'body', step: 'body', button: 'label' } as const;
    for (const [part, role] of Object.entries(roles) as [keyof typeof roles, 'display'][]) {
      const licensed = licensedLinkTypes[id]?.[part].face;
      if (licensed) expect(appFaces(role)).toContain(licensed);
      expect(linkTypes[id][part].face).toBe(standIn(licensed ?? linkTypes[id][part].face));
      expect(appFaces(role).map(standIn)).toContain(linkTypes[id][part].face);
    }
  },
);

it.each(Object.values(linkTypes))('has every open font it sets in public', (type) => {
  for (const face of facesOf(type)) {
    expect(existsSync(join(__dirname, '../../public', fontPath(face)))).toBe(true);
  }
});

it("holds PAR's type as it stands", () => {
  expect(typeOf(html)).toBe(typeOf(fillLinkPage(html, { ...links, venue: 'par' })));
});

it('takes the licensed fonts only when all of them are there', () => {
  const tapins = (licensedFaces: string[]) =>
    typeOf(fillLinkPage(html, { ...links, venue: 'tapins', licensedFaces }));
  const all = ['NewKansas-SemiBold', 'AreaNormal-Bold', 'AreaNormal-Extrabold'];
  expect(tapins(all)).toContain('/fonts/licensed/NewKansas-SemiBold.otf');
  expect(tapins(all.slice(1))).not.toContain('licensed');
});
