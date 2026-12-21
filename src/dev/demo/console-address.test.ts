import { consoleAddress, consoleFromUrl } from './console-address';

describe('the console address', () => {
  it('reads the console param from an Expo Go or a web link', () => {
    expect(consoleFromUrl('exp://192.168.1.5:8081/--/j/4824?console=192.168.1.5:8090')).toBe(
      '192.168.1.5:8090',
    );
    expect(consoleFromUrl('http://localhost:8081/join/4824?x=1&console=laptop.local%3A8090')).toBe(
      'laptop.local:8090',
    );
    expect(consoleFromUrl('http://localhost:8081/join/4824')).toBeNull();
    expect(consoleFromUrl('http://localhost:8081/?console=no-port')).toBeNull();
    expect(consoleFromUrl(null)).toBeNull();
  });

  it('takes the link, else the one remembered, else Metro’s host at the console port', () => {
    const metroHost = '10.0.0.2';
    expect(consoleAddress({ linked: 'a:1', remembered: 'b:2', metroHost })).toBe('a:1');
    expect(consoleAddress({ linked: null, remembered: 'b:2', metroHost })).toBe('b:2');
    expect(consoleAddress({ linked: null, remembered: null, metroHost })).toBe('10.0.0.2:8090');
    expect(consoleAddress({ linked: null, remembered: null, metroHost: null })).toBeNull();
  });
});
