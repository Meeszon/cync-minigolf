import { appClipLink, isAppleTouch, showsLanding } from './join-link-view';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

describe('isAppleTouch', () => {
  it('knows an iPhone, and an iPad that says it is a Mac by its touch', () => {
    expect(isAppleTouch({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(isAppleTouch({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true);
  });

  it('leaves out a Mac without touch and Android', () => {
    expect(isAppleTouch({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false);
    expect(isAppleTouch({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false);
  });
});

describe('showsLanding', () => {
  it('shows only on the web on an Apple device, for a code not already joined', () => {
    expect(showsLanding({ appleWeb: true, code: '1234', inThisRound: false })).toBe(true);
    expect(showsLanding({ appleWeb: false, code: '1234', inThisRound: false })).toBe(false);
    expect(showsLanding({ appleWeb: true, code: null, inThisRound: false })).toBe(false);
    expect(showsLanding({ appleWeb: true, code: '1234', inThisRound: true })).toBe(false);
  });
});

describe('appClipLink', () => {
  const page = { href: 'https://golf.example/j/1234', hostname: '10.0.0.5', port: '8082' };

  it('fills the configured link', () => {
    const template = 'https://appclip.apple.com/id?p=com.example.clip&code={code}';
    expect(appClipLink({ code: '1234', template, dev: true, page })).toBe(
      'https://appclip.apple.com/id?p=com.example.clip&code=1234',
    );
  });

  it('opens Expo Go on Metro in development, else the page itself', () => {
    expect(appClipLink({ code: '1234', template: undefined, dev: true, page })).toBe(
      'exp://10.0.0.5:8082/--/j/1234',
    );
    expect(appClipLink({ code: '1234', template: '', dev: false, page })).toBe(page.href);
  });
});
