import { WebSocketServer } from 'ws';

export const LINK_PATH = '/link';

const ROLES = ['phone', 'console', 'receipt'];

function keyOf(message) {
  try {
    const parsed = JSON.parse(message);
    return parsed?.type === 'key' ? parsed.key : null;
  } catch {
    return null;
  }
}

export function attachRelay(server, receipts) {
  const relay = new WebSocketServer({ server, path: LINK_PATH });
  const peers = Object.fromEntries(ROLES.map((role) => [role, new Set()]));
  const sendTo = (role, message) => {
    for (const peer of peers[role]) if (peer.readyState === peer.OPEN) peer.send(message);
  };

  const fromConsole = (message) => {
    const key = keyOf(message);
    if (key === 'nextVisitor') {
      sendTo('receipt', JSON.stringify({ type: 'receipt', code: receipts.print() }));
    }
    if (key === 'skipToRound') {
      const code = receipts.onScreen();
      if (code) sendTo('phone', JSON.stringify({ type: 'key', key, code }));
      return;
    }
    sendTo('phone', message);
  };

  relay.on('connection', (socket, request) => {
    const asked = new URL(request.url ?? '', 'http://relay.local').searchParams.get('role');
    const role = ROLES.includes(asked) ? asked : 'console';
    peers[role].add(socket);
    socket.on('message', (data) => {
      const message = data.toString();
      if (role === 'phone') sendTo('console', message);
      if (role === 'console') fromConsole(message);
    });
    socket.on('close', () => peers[role].delete(socket));
    socket.on('error', () => socket.terminate());
  });
}
