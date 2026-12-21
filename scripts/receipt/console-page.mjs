import { escapeHtml, page } from './html.mjs';
import { LINK_PATH } from './relay.mjs';

const BALL_KEYS = [
  { key: 'tee', label: 'On the tee', shortcut: 'ArrowDown', glyph: '↓' },
  { key: 'stroke', label: 'Stroke', shortcut: 'ArrowUp', glyph: '↑' },
  { key: 'holed', label: 'Holed', shortcut: 'ArrowRight', glyph: '→' },
  { key: 'undo', label: 'Undo last', shortcut: 'ArrowLeft', glyph: '←' },
];

const ROUND_KEYS = [
  { key: 'autoplay', label: 'Autoplay on' },
  { key: 'finish', label: 'Finish the round' },
  { key: 'ballsReturned', label: 'Balls returned' },
];

const STAND_KEYS = [
  { key: 'nextVisitor', label: 'Next visitor', withoutPhone: true },
  { key: 'skipToRound', label: 'Skip to round' },
];

const consoleStyle = `
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; padding: 16px; background: #1f2326; color: #e9ecef;
    font: 14px/1.4 system-ui, sans-serif; }
  .lost { margin: 0 0 14px; padding: 10px 12px; border-radius: 8px; background: #b3261e; color: #fff;
    font-weight: 700; text-align: center; }
  .lost[hidden] { display: none; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 0; align-items: baseline; }
  dt { color: #9aa3ab; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; }
  dd { margin: 0; font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .on { color: #ffd166; }
  .keys { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 18px; }
  .round, .stand, .venues { margin-top: 14px; }
  .venues { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .venues button { justify-content: center; text-align: center; }
  .venues button[aria-pressed="true"] { background: #ffd166; color: #1d1d1d; }
  button { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 44px;
    padding: 8px 12px; border: 0; border-radius: 8px; background: #3a4147; color: #fff;
    font: inherit; font-weight: 600; text-align: left; cursor: pointer; }
  button:hover:not(:disabled) { background: #48515a; }
  button.pressed { background: #5b6670; }
  button:disabled { opacity: .35; cursor: default; }
  kbd { font: 700 16px/1 system-ui, sans-serif; color: #ffd166; }
`;

const script = `
(function () {
  var SILENCE_MS = 3000;
  var BEAT_MS = 1000;
  var SHORTCUTS = ${JSON.stringify(Object.fromEntries(BALL_KEYS.map((k) => [k.shortcut, k.key])))};
  var lastPhoneAt = -Infinity;
  var enabled = {};
  var socket = null;
  var field = function (id) { return document.getElementById(id); };
  var shown = function (value) { return value === null || value === undefined ? '–' : String(value); };
  var buttons = Array.prototype.slice.call(document.querySelectorAll('button[data-key]'));
  var venueButtons = Array.prototype.slice.call(document.querySelectorAll('button[data-venue]'));
  var venue = venueButtons[0].dataset.venue;
  var connected = function () { return Date.now() - lastPhoneAt < SILENCE_MS; };

  function show(readout) {
    field('hole').textContent = shown(readout.hole);
    field('up').textContent = shown(readout.up);
    field('strokes').textContent = shown(readout.hole === null ? null : readout.strokes);
    field('autoplay').textContent = readout.autoplay ? 'On' : 'Off';
    field('autoplay').className = readout.autoplay ? 'on' : '';
    field('key-autoplay').firstChild.textContent = readout.autoplay ? 'Autoplay off' : 'Autoplay on';
  }

  function showKeys() {
    var live = connected();
    var open = socket !== null && socket.readyState === WebSocket.OPEN;
    buttons.forEach(function (button) {
      button.disabled = button.dataset.withoutPhone ? !open : !live || !enabled[button.dataset.key];
    });
    field('lost').hidden = live;
  }

  function press(key) {
    var button = field('key-' + key);
    if (!button || button.disabled || !socket || socket.readyState !== WebSocket.OPEN) return;
    var message = { type: 'key', key: key };
    if (key === 'nextVisitor') message.venue = venue;
    socket.send(JSON.stringify(message));
    button.classList.add('pressed');
    setTimeout(function () { button.classList.remove('pressed'); }, 120);
  }

  function connect() {
    var ws = new WebSocket('ws://' + location.host + '${LINK_PATH}?role=console');
    socket = ws;
    ws.onmessage = function (event) {
      var message;
      try { message = JSON.parse(event.data); } catch (e) { return; }
      if (message.type !== 'readout') return;
      lastPhoneAt = Date.now();
      enabled = message.keys || {};
      show(message.readout);
      showKeys();
    };
    ws.onclose = function () { setTimeout(connect, BEAT_MS); };
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () { press(button.dataset.key); });
  });
  venueButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      venue = button.dataset.venue;
      venueButtons.forEach(function (other) {
        other.setAttribute('aria-pressed', String(other === button));
      });
    });
  });
  document.addEventListener('keydown', function (event) {
    var key = SHORTCUTS[event.key];
    if (!key || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) press(key);
  });

  connect();
  showKeys();
  setInterval(function () {
    if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'beat' }));
  }, BEAT_MS);
  setInterval(showKeys, 250);
})();
`;

const button = ({ key, label, glyph, withoutPhone }) =>
  `<button type="button" id="key-${key}" data-key="${key}"${
    withoutPhone ? ' data-without-phone="1"' : ''
  } disabled><span>${label}</span>${glyph ? `<kbd>${glyph}</kbd>` : ''}</button>`;

const venueButton = ({ id, name }, index) =>
  `<button type="button" data-venue="${id}" aria-pressed="${index === 0}">${escapeHtml(name)}</button>`;

export function consolePage(venues) {
  const body = `
<p class="lost" id="lost">Phone not connected</p>
<dl>
  <dt>Hole</dt><dd id="hole">–</dd>
  <dt>Up</dt><dd id="up">–</dd>
  <dt>Strokes</dt><dd id="strokes">–</dd>
  <dt>Autoplay</dt><dd id="autoplay">–</dd>
</dl>
<div class="keys">${BALL_KEYS.map(button).join('')}</div>
<div class="keys round">${ROUND_KEYS.map(button).join('')}</div>
<div class="venues" role="group" aria-label="Venue">${venues.map(venueButton).join('')}</div>
<div class="keys stand">${STAND_KEYS.map(button).join('')}</div>
<script>${script}</script>`;
  return page('Console', consoleStyle, body);
}
