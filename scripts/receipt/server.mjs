import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { venueOfCode } from '../../src/round/simulator/desk-code.ts';
import {
  DEFAULT_PLAYERS,
  DEMO_VENUES,
  demoPlayers,
  demoVenue,
  demoVenueOfCode,
  freshCode,
  linkLook,
  PLAYER_CHOICES,
  receiptLook,
  VENUE_CHOICES,
} from './demo-venues.ts';
import { escapeHtml } from './html.mjs';
import { lanHost, metroFinder } from './network.mjs';
import { openPhoneLog } from './phone-log-file.mjs';
import { bundlePages, consolePage, receiptPage } from './pages.mjs';
import { attachRelay } from './relay.mjs';

const { values: args } = parseArgs({
  options: {
    port: { type: 'string', default: '8090' },
    'metro-port': { type: 'string' },
    host: { type: 'string' },
  },
});

const port = Number(args.port);
const host = args.host ?? lanHost();
const findMetro = metroFinder({
  pinned: args['metro-port'] ? Number(args['metro-port']) : null,
  skip: port,
});
const DEFAULT_METRO_PORT = 8081;
const NO_METRO = "Metro isn't running — start it with npm start";
const bundle = await bundlePages();
const RECENT_CODES = 10;
let pick = { venue: DEMO_VENUES[0], players: DEFAULT_PLAYERS };
let recentCodes = [];
let onScreen = null;
const CONSOLE_CHOICES = {
  venues: VENUE_CHOICES,
  players: PLAYER_CHOICES,
  defaultPlayers: DEFAULT_PLAYERS,
};

function print() {
  const code = freshCode(pick, recentCodes);
  recentCodes = [code, ...recentCodes].slice(0, RECENT_CODES);
  return code;
}

const isCode = (code) => /^\d{4}$/.test(code);
const fillMeta = (page, name, value) =>
  page.replace(`name="${name}" content=""`, `name="${name}" content="${escapeHtml(value)}"`);
const linkUrl = (code) => `http://${host}:${port}/j/${code}`;
const consoleQuery = `?console=${host}:${port}`;
const metroOrigin = (metroPort) => `http://${host}:${metroPort ?? DEFAULT_METRO_PORT}`;
const expoGoUrl = (metroPort) => `exp://${host}:${metroPort ?? DEFAULT_METRO_PORT}/--/j/{code}`;
const PUBLIC = new URL('../../public/', import.meta.url);
const PUBLIC_FILES = {
  '/favicon.svg': 'image/svg+xml',
  '/fonts/unbounded-700-latin.woff2': 'font/woff2',
  '/fonts/lexend-600-latin.woff2': 'font/woff2',
};

// The receipt link page as a host serves it, sending on to Metro: Expo Go stands in for the App Clip.
async function linkPage(metroPort, code) {
  const html = await readFile(new URL('join-link.html', PUBLIC), 'utf8');
  const withClip = fillMeta(html, 'app-clip-url', expoGoUrl(metroPort));
  const page = fillMeta(
    fillMeta(withClip, 'web-app', metroOrigin(metroPort)),
    'link-query',
    consoleQuery,
  );
  const codeVenue = isCode(code) ? venueOfCode(code) : null;
  if (!codeVenue) return page;
  const look = linkLook(codeVenue);
  return fillMeta(page, 'venue-look', JSON.stringify(look.ground))
    .replace(/(<meta name="theme-color" content=")[^"]*/, (_, open) => open + look.ground.top)
    .replace(/(<div class="tile">)[\s\S]*?(<\/div>)/, (_, open, close) => open + look.mark + close);
}

function send(response, status, html, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(html);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://receipt.local');
  try {
    if (request.method !== 'GET') return send(response, 404, 'Not found');
    if (url.pathname === '/') {
      const asked = url.searchParams.get('code') ?? '';
      const askedVenue = isCode(asked) ? demoVenueOfCode(asked) : null;
      if (!askedVenue) return send(response, 302, '', { Location: `/?code=${print()}` });
      onScreen = asked;
      const page = await receiptPage({
        code: asked,
        link: linkUrl(asked),
        look: receiptLook(askedVenue),
      });
      return send(response, 200, page);
    }
    if (url.pathname === '/console') return send(response, 200, consolePage(CONSOLE_CHOICES));
    const link = url.pathname.match(/^\/j\/([^/]+)\/?$/);
    if (link) return send(response, 200, await linkPage(await findMetro(), link[1]));
    const asset = bundle.get(url.pathname);
    if (asset) {
      response.writeHead(200, { 'Content-Type': asset.type, 'Cache-Control': 'no-store' });
      return response.end(asset.body);
    }
    const type = PUBLIC_FILES[url.pathname];
    if (type) {
      const file = await readFile(new URL(`.${url.pathname}`, PUBLIC));
      response.writeHead(200, { 'Content-Type': type });
      return response.end(file);
    }
    return send(response, 404, 'Not found');
  } catch (error) {
    console.error(error);
    return send(response, 500, 'Something went wrong');
  }
});

const phoneLog = openPhoneLog(fileURLToPath(new URL('../../logs/', import.meta.url)));

attachRelay(server, phoneLog, {
  print: (asked) => {
    pick = { venue: demoVenue(asked.venue), players: demoPlayers(asked.players) };
    onScreen = print();
    return { code: onScreen, venue: pick.venue };
  },
  onScreen: () => onScreen,
});

server.listen(port, async () => {
  const metroPort = await findMetro();
  console.log(`Receipt:  http://localhost:${port}/   (LAN: http://${host}:${port}/)`);
  console.log(`Console:  http://localhost:${port}/console`);
  console.log('Phone:    its console in logs/phone.log');
  console.log(metroPort ? `Metro:    port ${metroPort}` : `Metro:    ${NO_METRO}`);
  console.log(
    'Open the receipt on the laptop and scan its QR with the iPhone Camera; phone and laptop on the same wifi, `npm start` running.',
  );
});
