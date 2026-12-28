import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import QRCode from 'qrcode';
import { build } from 'vite';

import { escapeHtml } from './html.ts';
import { LINK_PATH } from './relay.mjs';

const BASE = '/assets/';
const TYPES = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };

export async function bundlePages() {
  const root = fileURLToPath(new URL('./pages/', import.meta.url));
  const { output } = await build({
    root,
    base: BASE,
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [tailwindcss()],
    oxc: { jsx: { runtime: 'automatic' } },
    build: {
      write: false,
      assetsInlineLimit: 0,
      rollupOptions: {
        input: ['receipt.tsx', 'console.tsx', 'styles.css'].map((file) => root + file),
        output: {
          entryFileNames: '[name].js',
          chunkFileNames: '[name].js',
          assetFileNames: '[name][extname]',
        },
      },
    },
  });
  return new Map(
    output.map((file) => [
      BASE + file.fileName,
      {
        type: TYPES[file.fileName.split('.').pop()] ?? 'application/octet-stream',
        body: file.type === 'chunk' ? file.code : file.source,
      },
    ]),
  );
}

const page = ({ title, name, data, theme = '', background }) => `<!DOCTYPE html>
<html lang="en" class="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escapeHtml(title)}</title>
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="${BASE}styles.css">
</head>
<body${background ? ` style="background: ${escapeHtml(background)} fixed"` : ''}>
<div id="root"></div>
<script type="application/json" id="page-data">${JSON.stringify({ ...data, linkPath: LINK_PATH }).replaceAll('<', '\\u003c')}</script>
<script type="module" src="${BASE}${name}.js"></script>
</body>
</html>`;

export const consolePage = (choices) =>
  page({ title: 'Console', name: 'console', theme: 'dark', data: choices });

export async function receiptPage({ code, players, link, look: { ground, ...look } }) {
  const now = new Date();
  return page({
    title: `Receipt · round ${code}`,
    name: 'receipt',
    background: ground,
    data: {
      code,
      players,
      look,
      qr: await QRCode.toString(link, { type: 'svg', margin: 0 }),
      date: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    },
  });
}
