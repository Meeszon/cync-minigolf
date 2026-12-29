const RIGHT_TO_LEFT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;
const ISOLATE = '\u2068';
const END = '\u2069';

export function isolated(name: string): string {
  return RIGHT_TO_LEFT.test(name) ? `${ISOLATE}${name}${END}` : name;
}

export function withoutIsolates(text: string): string {
  return text.replaceAll(ISOLATE, '').replaceAll(END, '');
}
