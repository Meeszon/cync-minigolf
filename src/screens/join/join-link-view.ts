export interface DeviceSigns {
  userAgent: string;
  maxTouchPoints: number;
}

export interface PageLocation {
  href: string;
  hostname: string;
  port: string;
}

// iPadOS Safari reports itself as a Mac; only touch tells it apart.
export function isAppleTouch({ userAgent, maxTouchPoints }: DeviceSigns): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 0;
}

export function showsLanding({
  appleWeb,
  code,
  inThisRound,
}: {
  appleWeb: boolean;
  code: string | null;
  inThisRound: boolean;
}): boolean {
  return appleWeb && code !== null && !inThisRound;
}

const CODE_SLOT = '{code}';
const METRO_PORT = '8081';

// OPEN: App Clip link from the landing page.
export function appClipLink({
  code,
  template,
  dev,
  page,
}: {
  code: string;
  template: string | undefined;
  dev: boolean;
  page: PageLocation;
}): string {
  if (template) return template.replaceAll(CODE_SLOT, code);
  if (dev) return `exp://${page.hostname}:${page.port || METRO_PORT}/--/j/${code}`;
  return page.href;
}
