import { connectedLine, logLines } from './phone-log';

describe('the phone log lines', () => {
  it('writes one line per entry, with a stack indented under it', () => {
    const message = JSON.stringify({
      type: 'log',
      entries: [
        { at: 1234, level: 'warn', text: '[probe] link' },
        { at: 1300, level: 'error', text: 'Error: no round\n    at join' },
      ],
    });
    expect(logLines(message)).toEqual([
      '+1234ms warn [probe] link',
      '+1300ms error Error: no round\n        at join',
    ]);
  });

  it('leaves every other message to the console', () => {
    expect(logLines(JSON.stringify({ type: 'readout' }))).toBeNull();
  });

  it('heads a connection with the local time', () => {
    expect(connectedLine(new Date(2026, 11, 22, 9, 5, 3))).toBe(
      '===== phone connected 2026-12-22 09:05:03 =====',
    );
  });
});
