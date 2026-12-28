import { isDeskCode, playersOfCode, venueOfCode } from '../../src/round/simulator/desk-code';
import { venues } from '../../src/venue/venues';
import {
  DEMO_VENUES,
  PLAYER_CHOICES,
  demoPlayers,
  demoVenue,
  freshCode,
  linkLook,
  receiptLook,
} from './demo-venues';

const sequence = (...values: number[]) => {
  let next = 0;
  return () => values[next++ % values.length];
};

describe('freshCode', () => {
  it.each(DEMO_VENUES)('prints a passing code at %s for every number of players', (venue) => {
    for (const players of PLAYER_CHOICES) {
      const code = freshCode({ venue, players }, []);
      expect(venueOfCode(code)).toBe(venue);
      expect(playersOfCode(code)).toBe(players);
      expect(isDeskCode(code, '')).toBe(true);
    }
  });

  it('prints no code again that it printed lately', () => {
    const pick = { venue: 'tapins', players: 4 } as const;
    expect(freshCode(pick, ['3025', '3070'], sequence(0, 0.05, 0.1))).toBe('3126');
  });
});

it('offers PAR, Tap Ins and Sand Valley, PAR first; anything else is PAR', () => {
  expect(DEMO_VENUES).toEqual(['par', 'tapins', 'sandvalley']);
  expect(demoVenue('cync')).toBe('par');
  expect(demoVenue('sandvalley')).toBe('sandvalley');
});

it('offers 2 to 6 players; anything else is 4', () => {
  expect(PLAYER_CHOICES).toEqual([2, 3, 4, 5, 6]);
  expect(demoPlayers(6)).toBe(6);
  expect([undefined, 7, '2'].map(demoPlayers)).toEqual([4, 4, 4]);
});

describe('the look for the pages', () => {
  it.each(DEMO_VENUES)("takes %s's ground, ink and mark from the app", (venue) => {
    const { ground } = venues[venue].brand.gradients;
    const look = linkLook(venue);
    expect(look.ground.top).toBe(ground.colors[0]);
    expect(look.ground.image).toContain(ground.colors.at(-1));
    expect(look.ground.ink).toBe(venues[venue].brand.colors.ink);
    for (const path of venues[venue].brand.ball.seatMark.paths) {
      expect(look.mark).toContain(path.d);
    }
  });

  it("draws PAR's mark 94 wide on the link page", () => {
    expect(linkLook('par').mark).toMatch(
      /^<svg width="94" height="68.16" viewBox="0 0 157.64 114.3"/,
    );
  });

  it('says Day pass on PAR’s receipt only', () => {
    expect(receiptLook('par')).toMatchObject({ name: null, dayPass: true });
    expect(receiptLook('tapins')).toMatchObject({ name: 'Tap Ins', dayPass: false });
  });
});
