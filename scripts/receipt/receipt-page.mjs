import QRCode from 'qrcode';

import { escapeHtml, page } from './html.mjs';
import { LINK_PATH } from './relay.mjs';

export const NO_METRO = "Metro isn't running — start it with npm start";

const RETRY_MS = 1000;

const reprint = `
(function connect() {
  var ws = new WebSocket('ws://' + location.host + '${LINK_PATH}?role=receipt');
  ws.onmessage = function (event) {
    var message;
    try { message = JSON.parse(event.data); } catch (e) { return; }
    if (message.type === 'receipt') location.replace('/?code=' + encodeURIComponent(message.code));
  };
  ws.onclose = function () { setTimeout(connect, ${RETRY_MS}); };
})();
`;

const failingCode = (code) => code.slice(0, 3) + ((Number(code[3]) + 1) % 10);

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
  .mark svg { display: block; margin: 4px auto 10px; }
  h1 { font-size: 22px; letter-spacing: .3em; text-transform: uppercase; margin: 0 0 2px; }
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

export async function receiptPage({ code, link, metroPort, look }) {
  const qr = await QRCode.toString(link, { type: 'svg', margin: 1 });
  const now = new Date();
  const date = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const line = (label, amount) =>
    `<div class="line"><span>${label}</span><span>${amount}</span></div>`;
  const body = `
<div class="sheet"><main class="paper">
  <div class="mark">${look.mark}</div>
  ${look.name ? `<h1>${escapeHtml(look.name)}</h1>` : '<h1>MINIGOLF</h1><div class="muted">Course &amp; Bar</div>'}
  ${look.dayPass ? '<div class="muted">Day pass</div>' : ''}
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
</aside>
<script>${reprint}</script>`;
  return page(`Receipt · round ${code}`, receiptStyle, body);
}
