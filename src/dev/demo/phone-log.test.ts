import { createLogBuffer, logEntry } from './phone-log';

describe('a phone log entry', () => {
  it('joins the values as the console shows them', () => {
    expect(logEntry('info', ['[probe]', 3, { code: '2026' }, undefined], 12)).toEqual({
      at: 12,
      level: 'info',
      text: '[probe] 3 {"code":"2026"} undefined',
    });
  });

  it('keeps an error with its stack', () => {
    const error = new Error('no round');
    error.stack = 'Error: no round\n    at join (join.ts:4)';
    expect(logEntry('error', ['Uncaught:', error], 0).text).toBe(
      'Uncaught: Error: no round\n    at join (join.ts:4)',
    );
  });

  it('survives a value that cannot be written as JSON', () => {
    const loop: { self?: unknown } = {};
    loop.self = loop;
    expect(logEntry('log', [loop], 0).text).toBe('[object Object]');
  });
});

describe('the log buffer', () => {
  it('keeps the newest entries up to its size, and hands them over once', () => {
    const buffer = createLogBuffer(2);
    for (const text of ['a', 'b', 'c']) buffer.push(logEntry('log', [text], 0));
    expect(buffer.take().map((entry) => entry.text)).toEqual(['b', 'c']);
    expect(buffer.take()).toEqual([]);
  });
});
