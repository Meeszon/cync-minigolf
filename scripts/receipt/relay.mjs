import { WebSocketServer } from 'ws';

export const LINK_PATH = '/link';

export function attachRelay(server) {
  const relay = new WebSocketServer({ server, path: LINK_PATH });
  const peers = { phone: new Set(), console: new Set() };
  relay.on('connection', (socket, request) => {
    const role =
      new URL(request.url ?? '', 'http://relay.local').searchParams.get('role') === 'phone'
        ? 'phone'
        : 'console';
    const others = role === 'phone' ? peers.console : peers.phone;
    peers[role].add(socket);
    socket.on('message', (data) => {
      const message = data.toString();
      for (const peer of others) if (peer.readyState === peer.OPEN) peer.send(message);
    });
    socket.on('close', () => peers[role].delete(socket));
    socket.on('error', () => socket.terminate());
  });
}
