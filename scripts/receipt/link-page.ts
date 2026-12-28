import type { VenueId } from '../../src/venue/types';
import { linkLook } from './demo-venues';
import { escapeHtml } from './html';
import { linkTypeCss } from './link-type';

interface LinkPage {
  clip: string;
  web: string;
  query: string;
  venue: VenueId | null;
  licensedFaces: readonly string[];
}

function swap(page: string, part: RegExp, replacement: string): string {
  if (!part.test(page)) throw new Error(`join-link.html has no ${part}`);
  return page.replace(part, () => replacement);
}

function fillMeta(page: string, name: string, value: string): string {
  return swap(
    page,
    new RegExp(`<meta name="${name}" content="[^"]*"`),
    `<meta name="${name}" content="${escapeHtml(value)}"`,
  );
}

export function fillLinkPage(
  html: string,
  { clip, web, query, venue, licensedFaces }: LinkPage,
): string {
  let page = fillMeta(html, 'app-clip-url', clip);
  page = fillMeta(page, 'web-app', web);
  page = fillMeta(page, 'link-query', query);
  if (!venue) return page;
  const { ground, coursePicker } = linkLook(venue);
  page = fillMeta(page, 'venue-look', JSON.stringify(ground));
  page = fillMeta(page, 'course-picker', String(coursePicker));
  page = fillMeta(page, 'theme-color', ground.top);
  page = swap(
    page,
    /<style id="venue-type">[\s\S]*?<\/style>/,
    `<style id="venue-type">\n${linkTypeCss(venue, licensedFaces)}\n</style>`,
  );
  return page.replace(/\/(intro-(?:pick|count))-par\.webp/g, `/$1-${venue}.webp`);
}
