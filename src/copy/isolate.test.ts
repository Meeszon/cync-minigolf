import { t } from '.';
import { isolated, withoutIsolates } from './isolate';

describe('names inside a sentence', () => {
  it('keeps a right-to-left name from turning the sentence around', () => {
    expect(t().results.headline({ kind: 'winner', name: 'محمد' })).toBe(
      '\u2068محمد\u2069 takes it!',
    );
    expect(withoutIsolates(isolated('محمد'))).toBe('محمد');
  });

  it('leaves other names as they are', () => {
    expect(['Mike', '小明', 'Ễn', 'Анна'].map(isolated)).toEqual(['Mike', '小明', 'Ễn', 'Анна']);
  });
});
