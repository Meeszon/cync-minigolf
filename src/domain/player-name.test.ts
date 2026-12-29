import { cleanName, initialOf, nameProblem, typedName } from './player-name';

const E_ACUTE = 'e\u0301';

describe('typedName', () => {
  it.each([
    'José',
    'Zoë',
    '李',
    '김민준',
    'さくら',
    'Łukasz',
    'प्रिया',
    "O'Neil",
    'O’Neil',
    'P.J',
    'Tom 2',
  ])('keeps %s as typed', (name) => expect(typedName(name)).toBe(name));

  it.each([
    ['Sam😀', 'Sam'],
    ['❤️Sam', 'Sam'],
    ['👩‍👩‍👧👍🏽', ''],
    ['🇳🇱', ''],
    ['S@m_#!', 'Sm'],
    ['<Bo>', 'Bo'],
    ['1️⃣', '1'],
  ])('drops the signs from %s', (typed, name) => expect(typedName(typed)).toBe(name));

  it('keeps the spaces of a name still being typed, and pasted ones as plain spaces', () => {
    expect(typedName('Mary ')).toBe('Mary ');
    expect(typedName('Mary\u00a0Ann')).toBe('Mary Ann');
  });

  it('keeps an accent sent as its own character, but not one without a letter', () => {
    expect(typedName(`Jos${E_ACUTE}`)).toBe('José');
    expect(typedName('\u0301Sam')).toBe('Sam');
  });

  it('stops at 12 characters without splitting one', () => {
    expect(typedName('Bartholomew the Great')).toBe('Bartholomew ');
    expect(typedName(`Bartholomew${E_ACUTE}`)).toBe('Bartholomewé');
    expect(typedName('Bartholomew𠮷')).toBe('Bartholomew𠮷');
    expect(typedName('Bartholomewx\u0323\u0304')).toBe('Bartholomew');
  });
});

describe('cleanName', () => {
  it('is the typed name without the spaces around it', () => {
    expect(cleanName('  Alex  ')).toBe('Alex');
    expect(cleanName('  Bartholomew the Great')).toBe('Bartholomew');
  });
});

describe('nameProblem', () => {
  it.each(['Bo', 'P.J', 'Tom 2', 'A1b', '李', '율', 'é.é'])('accepts %s', (name) =>
    expect(nameProblem(name)).toBeNull(),
  );

  it.each(['P.', '12', 'B', 'é', '-', 'ㅇ'])('finds %s too short', (name) =>
    expect(nameProblem(name)).toBe('tooShort'),
  );

  it.each(['', '   ', '😀'])('finds no name in "%s"', (name) =>
    expect(nameProblem(name)).toBe('empty'),
  );
});

describe('initialOf', () => {
  it('is the first letter, upper case, or empty for no name', () => {
    expect(initialOf(' mike')).toBe('M');
    expect(initialOf('')).toBe('');
  });

  it('skips a sign in front of the name', () => {
    expect(['’t Hart', "'Ali", '.Max'].map(initialOf)).toEqual(['T', 'A', 'M']);
  });
});
