import { memoryStorage } from '@/round/storage';

import { followLaunchLink } from './launch-link';

const link = 'exp://10.0.0.2:8081/--/j/3160';

describe('followLaunchLink', () => {
  it('opens the launch link when the router starts at the root', async () => {
    expect(await followLaunchLink('', link, memoryStorage())).toBe('/j/3160');
  });

  it('follows a launch link only once, so a reload resumes where the phone is', async () => {
    const storage = memoryStorage();
    await followLaunchLink('/', link, storage);
    expect(await followLaunchLink('/', link, storage)).toBe('/');
    expect(await followLaunchLink('/', 'exp://10.0.0.2:8081/--/j/4021', storage)).toBe('/j/4021');
  });

  it('keeps a path the router already has, and ignores a launch without a path', async () => {
    expect(await followLaunchLink('/j/2822', link, memoryStorage())).toBe('/j/2822');
    expect(await followLaunchLink('/', 'exp://10.0.0.2:8081', memoryStorage())).toBe('/');
  });
});
