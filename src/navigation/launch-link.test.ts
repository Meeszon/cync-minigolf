import { memoryStorage } from '@/round/storage';

import { takeLaunchLink } from './launch-link';

const link = 'exp://10.0.0.2:8081/--/j/1720?console=10.0.0.2:8090';

describe('takeLaunchLink', () => {
  it('takes the join code from a receipt launch link', async () => {
    expect(await takeLaunchLink(link, memoryStorage())).toBe('1720');
  });

  it('takes a launch link only once, so a reload resumes where the phone is', async () => {
    const storage = memoryStorage();
    await takeLaunchLink(link, storage);
    expect(await takeLaunchLink(link, storage)).toBeNull();
    expect(await takeLaunchLink('exp://10.0.0.2:8081/--/j/4021', storage)).toBe('4021');
  });

  it('ignores a launch without a join link', async () => {
    expect(await takeLaunchLink('exp://10.0.0.2:8081', memoryStorage())).toBeNull();
    expect(await takeLaunchLink(null, memoryStorage())).toBeNull();
  });
});
