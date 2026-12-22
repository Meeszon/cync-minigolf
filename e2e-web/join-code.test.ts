import { isDeskCode, venueOfCode } from '@/round/simulator/desk-code';

import { PAR_CODE } from './join-code';

test('the e2e join code is a valid code at PAR, the course the e2e walk expects', () => {
  expect(isDeskCode(PAR_CODE, '')).toBe(true);
  expect(venueOfCode(PAR_CODE)).toBe('par');
});
