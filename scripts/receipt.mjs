import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { parseArgs } from 'node:util';

import QRCode from 'qrcode';

import { deskCodeFrom } from '../src/round/simulator/desk-code.ts';

const { values: args } = parseArgs({
  options: {
    port: { type: 'string', default: '8090' },
    'metro-port': { type: 'string' },
    host: { type: 'string' },
  },
});

const port = Number(args.port);
const pinnedMetroPort = args['metro-port'] ? Number(args['metro-port']) : null;
const host = args.host ?? lanHost();
const METRO_PORTS = Array.from({ length: 10 }, (_, i) => 8081 + i).filter((p) => p !== port);
const METRO_CACHE_MS = 3_000;
let metro = { port: null, checkedAt: -Infinity };
let lastFreshCode = null;

async function metroAnswers(candidate) {
  try {
    const response = await fetch(`http://127.0.0.1:${candidate}/status`, {
      signal: AbortSignal.timeout(500),
    });
    return (await response.text()).includes('packager-status:running');
  } catch {
    return false;
  }
}

async function findMetro() {
  if (pinnedMetroPort) return pinnedMetroPort;
  if (Date.now() - metro.checkedAt < METRO_CACHE_MS) return metro.port;
  const answers = await Promise.all(METRO_PORTS.map(metroAnswers));
  metro = { port: METRO_PORTS[answers.indexOf(true)] ?? null, checkedAt: Date.now() };
  return metro.port;
}

function freshCode() {
  let code;
  do {
    code = deskCodeFrom(String(Math.floor(Math.random() * 1000)).padStart(3, '0'));
  } while (code === lastFreshCode);
  lastFreshCode = code;
  return code;
}

const failingCode = (code) => code.slice(0, 3) + ((Number(code[3]) + 1) % 10);

function lanHost() {
  const virtual = /vethernet|wsl|virtualbox|vmware|hyper-v|docker|vbox|loopback/i;
  const candidates = Object.entries(networkInterfaces()).flatMap(([name, addresses]) =>
    (addresses ?? [])
      .filter((address) => address.family === 'IPv4' && !address.internal)
      .map((address) => ({ name, ip: address.address })),
  );
  const rank = (ip) => {
    if (ip.startsWith('192.168.')) return 0;
    if (ip.startsWith('10.')) return 1;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 2;
    return 3;
  };
  const real = candidates.filter((candidate) => !virtual.test(candidate.name));
  const pool = real.length > 0 ? real : candidates;
  pool.sort((a, b) => rank(a.ip) - rank(b.ip));
  return pool[0]?.ip ?? 'localhost';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const isCode = (code) => /^\d{4}$/.test(code);
const landingUrl = (code) => `http://${host}:${port}/j/${code}`;
const expoGoUrl = (code, metroPort) => `exp://${host}:${metroPort}/--/j/${code}`;
const webUrl = (code, metroPort) => `http://${host}:${metroPort}/j/${code}`;
const NO_METRO = "Metro isn't running — start it with npm start";

function page(title, style, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(title)}</title>
<style>${style}</style>
</head>
<body>${body}</body>
</html>`;
}

const receiptStyle = `
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: 28px; padding: 40px 16px; background: #2b2f33;
    font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace; color: #1d1d1d; }
  .paper { width: 300px; background: #fdfdfb; padding: 28px 22px 34px; text-align: center;
    font-size: 13px; line-height: 1.5; 
    --torn: conic-gradient(from 135deg at top, #0000, #000 1deg 90deg, #0000 91deg) top / 12px 51% repeat-x,
      conic-gradient(from -45deg at bottom, #0000, #000 1deg 90deg, #0000 91deg) bottom / 12px 51% repeat-x;
    -webkit-mask: var(--torn); mask: var(--torn); }
  .sheet { filter: drop-shadow(0 18px 24px rgba(0,0,0,.35)); }
  h1 { font-size: 22px; letter-spacing: .3em; margin: 8px 0 2px; }
  .muted { color: #666; }
  hr { border: 0; border-top: 1px dashed #999; margin: 14px 0; }
  .line { display: flex; justify-content: space-between; text-align: left; gap: 12px; }
  .total { font-weight: 700; font-size: 15px; }
  .qr { width: 196px; margin: 6px auto 4px; }
  .qr svg { display: block; width: 100%; height: auto; }
  .scan { font-weight: 700; margin-top: 4px; }
  .dev { width: 300px; color: #c9ced3; font: 12px/1.5 system-ui, sans-serif; border: 1px dashed #59606a;
    border-radius: 8px; padding: 12px 14px; }
  .dev strong { color: #ffd166; letter-spacing: .08em; }
  .dev .warn { margin: 0 0 10px; padding: 8px 10px; border-radius: 6px; background: #5c1f1f; color: #ffd7d7; font-weight: 600; }
  .dev .new { display: block; margin: 10px 0; padding: 10px; border-radius: 6px; background: #ffd166;
    color: #1d1d1d; text-align: center; font-weight: 700; text-decoration: none; }
  .dev form { display: flex; gap: 8px; margin: 8px 0; }
  .dev input { width: 90px; font: 15px ui-monospace, monospace; padding: 6px 8px; border-radius: 6px;
    border: 1px solid #59606a; background: #1f2326; color: #fff; }
  .dev button { padding: 6px 12px; border-radius: 6px; border: 0; background: #ffd166; font-weight: 600; cursor: pointer; }
`;

async function receiptPage(code, metroPort) {
  const qr = await QRCode.toString(landingUrl(code), { type: 'svg', margin: 1 });
  const now = new Date();
  const date = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const line = (label, amount) =>
    `<div class="line"><span>${label}</span><span>${amount}</span></div>`;
  const body = `
<div class="sheet"><main class="paper">
  <h1>MINIGOLF</h1>
  <div class="muted">Course &amp; Bar</div>
  <hr>
  <div class="line muted"><span>${escapeHtml(date)}</span><span>${escapeHtml(time)}</span></div>
  <div class="line muted"><span>Till 2</span><span>Receipt #0042</span></div>
  <hr>
  ${line('Round of minigolf &times; 4 balls', '&euro; 36.00')}
  ${line('Lemonade &times; 2', '&euro; 7.00')}
  <hr>
  ${line('<span class="total">TOTAL</span>', '<span class="total">&euro; 43.00</span>')}
  ${line('Paid by card', '&euro; 43.00')}
  <hr>
  <div class="qr">${qr}</div>
  <div class="scan">Scan to join your round</div>
  <div>Round code ${escapeHtml(code)}</div>
  <hr>
  <div class="muted">Thank you and have fun!</div>
</main></div>
<aside class="dev">
  ${metroPort ? '' : `<p class="warn">${escapeHtml(NO_METRO)}</p>`}
  <strong>DEV ONLY</strong> &middot; not part of the receipt
  <a class="new" href="/">New receipt (new round)</a>
  <form method="get" action="/">
    <input name="code" value="${escapeHtml(code)}" inputmode="numeric" pattern="\\d{4}" maxlength="4" required aria-label="Round code">
    <button type="submit">Print with this code</button>
  </form>
  Each receipt is a new round; scanning the same receipt again joins the same round. A code whose last digit fails the check tests the wrong-code shake, e.g. ${escapeHtml(failingCode(code))}.
</aside>`;
  return page(`Receipt · round ${code}`, receiptStyle, body);
}

const landingStyle = `
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;
    justify-content: flex-end; background: #0b0c0e; color: #f4f4f5;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; }
  .note { margin: auto 24px 0; padding-top: 48px; text-align: center; font-size: 12px; color: #7d828a; }
  .card { margin: 24px 10px calc(10px + env(safe-area-inset-bottom)); padding: 22px 20px 18px;
    border-radius: 28px; background: #1c1d21; }
  .app { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
  .icon { width: 58px; height: 58px; border-radius: 14px; flex: none;
    background: radial-gradient(circle at 35% 35%, #fff 0 9px, transparent 10px), linear-gradient(160deg, #3fa45b, #1c6b35); }
  .name { font-size: 20px; font-weight: 600; }
  .sub { font-size: 15px; color: #a1a5ac; margin-top: 2px; }
  .open { display: block; text-align: center; padding: 15px; border-radius: 14px; background: #0a84ff;
    color: #fff; font-size: 17px; font-weight: 600; text-decoration: none; }
  .web { display: block; text-align: center; margin-top: 14px; font-size: 14px; color: #8ab4ff; }
  .plain { margin: auto 24px; text-align: center; font-size: 17px; color: #c9ced3; }
`;

function landingPage(code, metroPort) {
  if (!isCode(code)) {
    return page(
      'Minigolf',
      landingStyle,
      `<p class="plain">This link has no round code. Scan the QR on your receipt again.</p>`,
    );
  }
  const body = `
<p class="note">Stands in for Apple's App Clip card: Open launches Expo Go, which plays the App Clip.${metroPort ? '' : `<br><strong>${escapeHtml(NO_METRO)}</strong>`}</p>
<section class="card">
  <div class="app">
    <div class="icon" aria-hidden="true"></div>
    <div>
      <div class="name">Minigolf</div>
      <div class="sub">Join your round &middot; code ${escapeHtml(code)}</div>
    </div>
  </div>
  <a class="open" href="${escapeHtml(expoGoUrl(code, metroPort ?? 8081))}">Open</a>
  <a class="web" href="${escapeHtml(webUrl(code, metroPort ?? 8081))}">Continue on the web</a>
</section>`;
  return page(`Minigolf · join ${code}`, landingStyle, body);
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
      return send(response, 200, await receiptPage(asked, await findMetro()));
    }
    const join = /^\/j\/([^/]*)\/?$/.exec(url.pathname);
    if (join) return send(response, 200, landingPage(join[1], await findMetro()));
    return send(response, 404, 'Not found');
  } catch (error) {
    console.error(error);
    return send(response, 500, 'Something went wrong');
  }
});

server.listen(port, async () => {
  const metroPort = await findMetro();
  console.log(`Receipt:  http://localhost:${port}/   (LAN: http://${host}:${port}/)`);
  console.log(metroPort ? `Metro:    port ${metroPort}` : `Metro:    ${NO_METRO}`);
  console.log(
    'Open the receipt on the laptop and scan its QR with the iPhone Camera; phone and laptop on the same wifi, `npm start` running.',
  );
});
