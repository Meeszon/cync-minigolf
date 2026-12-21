import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { parseArgs } from 'node:util';

import { deskCodeFrom } from '../../src/round/simulator/desk-code.ts';
import { consolePage } from './console-page.mjs';
import { escapeHtml } from './html.mjs';
import { lanHost, metroFinder } from './network.mjs';
import { NO_METRO, receiptPage } from './receipt-page.mjs';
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
let lastFreshCode = null;
let onScreen = null;

const randomDigit = (low, high) => String(low + Math.floor(Math.random() * (high - low + 1)));

function freshCode() {
  let code;
  do {
    code = deskCodeFrom(randomDigit(1, 4) + randomDigit(0, 9) + randomDigit(0, 9));
  } while (code === lastFreshCode);
  lastFreshCode = code;
  return code;
}

const isCode = (code) => /^\d{4}$/.test(code);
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
async function linkPage(metroPort) {
  const html = await readFile(new URL('join-link.html', PUBLIC), 'utf8');
  const fill = (page, name, value) =>
    page.replace(`name="${name}" content=""`, `name="${name}" content="${escapeHtml(value)}"`);
  const withClip = fill(html, 'app-clip-url', expoGoUrl(metroPort));
  return fill(fill(withClip, 'web-app', metroOrigin(metroPort)), 'link-query', consoleQuery);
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
      if (!isCode(asked)) return send(response, 302, '', { Location: `/?code=${freshCode()}` });
      onScreen = asked;
      const page = await receiptPage({
        code: asked,
        link: linkUrl(asked),
        metroPort: await findMetro(),
      });
      return send(response, 200, page);
    }
    if (url.pathname === '/console') return send(response, 200, consolePage());
    if (/^\/j\/[^/]+\/?$/.test(url.pathname)) {
      return send(response, 200, await linkPage(await findMetro()));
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

attachRelay(server, {
  print: () => (onScreen = freshCode()),
  onScreen: () => onScreen,
});

server.listen(port, async () => {
  const metroPort = await findMetro();
  console.log(`Receipt:  http://localhost:${port}/   (LAN: http://${host}:${port}/)`);
  console.log(`Console:  http://localhost:${port}/console`);
  console.log(metroPort ? `Metro:    port ${metroPort}` : `Metro:    ${NO_METRO}`);
  console.log(
    'Open the receipt on the laptop and scan its QR with the iPhone Camera; phone and laptop on the same wifi, `npm start` running.',
  );
});
