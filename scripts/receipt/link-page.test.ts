import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { hasCourses } from '../../src/venue/course';
import { venues } from '../../src/venue/venues';
import { DEMO_VENUES } from './demo-venues';
import { fillLinkPage } from './link-page';

const html = readFileSync(join(__dirname, '../../public/join-link.html'), 'utf8');
const links = { clip: 'exp://laptop/--/j/{code}', web: 'http://laptop', query: '?console=a&b' };

it.each(DEMO_VENUES)("fills the static page with the links and %s's look", (venue) => {
  const page = fillLinkPage(html, { ...links, venue });
  const { brand } = venues[venue];
  expect(page).toContain('name="app-clip-url" content="exp://laptop/--/j/{code}"');
  expect(page).toContain('name="link-query" content="?console=a&amp;b"');
  expect(page).toContain(`name="course-picker" content="${hasCourses(venues[venue])}"`);
  expect(page).toContain(`name="theme-color" content="${brand.gradients.ground.colors[0]}"`);
  expect(page).toContain(`&quot;ink&quot;:&quot;${brand.colors.ink}&quot;`);
  for (const path of brand.ball.seatMark.paths) expect(page).toContain(path.d);
});

it('leaves the look to the static page without a venue', () => {
  const page = fillLinkPage(html, { ...links, venue: null });
  expect(page).toContain('name="venue-look" content=""');
  expect(page).toContain('name="course-picker" content=""');
});
