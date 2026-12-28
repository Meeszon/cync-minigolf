import type { VenueId } from '../../src/venue/types';
import { linkLook } from './demo-venues';
import { escapeHtml } from './html';

interface LinkPage {
  clip: string;
  web: string;
  query: string;
  venue: VenueId | null;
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

export function fillLinkPage(html: string, { clip, web, query, venue }: LinkPage): string {
  let page = fillMeta(html, 'app-clip-url', clip);
  page = fillMeta(page, 'web-app', web);
  page = fillMeta(page, 'link-query', query);
  if (!venue) return page;
  const { ground, mark, coursePicker } = linkLook(venue);
  page = fillMeta(page, 'venue-look', JSON.stringify(ground));
  page = fillMeta(page, 'course-picker', String(coursePicker));
  page = fillMeta(page, 'theme-color', ground.top);
  return swap(page, /<symbol id="mark"[\s\S]*?<\/symbol>/, mark);
}
