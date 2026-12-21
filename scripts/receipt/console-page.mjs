import { page } from './html.mjs';
import { LINK_PATH } from './relay.mjs';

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
`;

const script = `
(function () {
  var SILENCE_MS = 3000;
  var BEAT_MS = 1000;
  var lastPhoneAt = -Infinity;
  var socket = null;
  var field = function (id) { return document.getElementById(id); };
  var shown = function (value) { return value === null || value === undefined ? '–' : String(value); };

  function show(readout) {
    field('hole').textContent = shown(readout.hole);
    field('up').textContent = shown(readout.up);
    field('strokes').textContent = shown(readout.hole === null ? null : readout.strokes);
    field('autoplay').textContent = readout.autoplay ? 'On' : 'Off';
    field('autoplay').className = readout.autoplay ? 'on' : '';
  }

  function connect() {
    var ws = new WebSocket('ws://' + location.host + '${LINK_PATH}?role=console');
    socket = ws;
    ws.onmessage = function (event) {
      var message;
      try { message = JSON.parse(event.data); } catch (e) { return; }
      if (message.type !== 'readout') return;
      lastPhoneAt = Date.now();
      show(message.readout);
    };
    ws.onclose = function () { setTimeout(connect, BEAT_MS); };
  }

  connect();
  setInterval(function () {
    if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'beat' }));
  }, BEAT_MS);
  setInterval(function () {
    field('lost').hidden = Date.now() - lastPhoneAt < SILENCE_MS;
  }, 250);
})();
`;

export function consolePage() {
  const body = `
<p class="lost" id="lost">Phone not connected</p>
<dl>
  <dt>Hole</dt><dd id="hole">–</dd>
  <dt>Up</dt><dd id="up">–</dd>
  <dt>Strokes</dt><dd id="strokes">–</dd>
  <dt>Autoplay</dt><dd id="autoplay">–</dd>
</dl>
<script>${script}</script>`;
  return page('Console', consoleStyle, body);
}
