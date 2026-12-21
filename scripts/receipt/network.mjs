import { networkInterfaces } from 'node:os';

const METRO_CACHE_MS = 3_000;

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

export function metroFinder({ pinned, skip }) {
  const ports = Array.from({ length: 10 }, (_, i) => 8081 + i).filter((p) => p !== skip);
  let metro = { port: null, checkedAt: -Infinity };
  return async function findMetro() {
    if (pinned) return pinned;
    if (Date.now() - metro.checkedAt < METRO_CACHE_MS) return metro.port;
    const answers = await Promise.all(ports.map(metroAnswers));
    metro = { port: ports[answers.indexOf(true)] ?? null, checkedAt: Date.now() };
    return metro.port;
  };
}

export function lanHost() {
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
