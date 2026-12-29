import type { VenueId } from '../../src/venue/types';

const LINE_HEIGHTS = { title: 36, line: 22, step: 25, button: 22 };

type Part = keyof typeof LINE_HEIGHTS;

interface PartType {
  face: string;
  size: number;
  tracking?: number;
  drop?: number;
  missingSignsFrom?: string;
}

type LinkType = Record<Part, PartType>;

const unboundedLexend: LinkType = {
  title: { face: 'Unbounded_600SemiBold', size: 32, tracking: -0.016 },
  line: { face: 'Lexend_400Regular', size: 16 },
  step: { face: 'Lexend_500Medium', size: 18 },
  button: { face: 'Unbounded_400Regular', size: 18 },
};

export const linkTypes: Readonly<Record<VenueId, LinkType>> = {
  par: unboundedLexend,
  cync: unboundedLexend,
  sandvalley: {
    title: { face: 'DMSerifDisplay_400Regular', size: 40.5, drop: -3 },
    line: { face: 'HankenGrotesk_400Regular', size: 17 },
    step: { face: 'HankenGrotesk_600SemiBold', size: 19 },
    button: { face: 'Rubik_500Medium', size: 20.5 },
  },
  tapins: {
    title: { face: 'Fraunces_600SemiBold', size: 36.5, tracking: 0.035 },
    line: { face: 'HankenGrotesk_700Bold', size: 17 },
    step: { face: 'HankenGrotesk_800ExtraBold', size: 19 },
    button: { face: 'HankenGrotesk_800ExtraBold', size: 21.5, tracking: 0.025 },
  },
};

const areaExtrabold = {
  face: 'AreaNormal-Extrabold',
  size: 17.5,
  missingSignsFrom: 'HankenGrotesk_800ExtraBold',
};

export const licensedLinkTypes: Readonly<Partial<Record<VenueId, LinkType>>> = {
  tapins: {
    title: { face: 'NewKansas-SemiBold', size: 36.5, tracking: 0.035, drop: 1.5 },
    line: { face: 'AreaNormal-Bold', size: 15.5, missingSignsFrom: 'HankenGrotesk_800ExtraBold' },
    step: areaExtrabold,
    button: { ...areaExtrabold, size: 20, tracking: 0.025 },
  },
};

const PARTS = Object.keys(LINE_HEIGHTS) as Part[];

export const facesOf = (type: LinkType) => [
  ...new Set(PARTS.flatMap((part) => [type[part].face, type[part].missingSignsFrom ?? []].flat())),
];

const isLicensed = (face: string) => !face.includes('_');

const kebab = (name: string) =>
  name
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

export function fontPath(face: string): string {
  if (isLicensed(face)) return `/fonts/licensed/${face}.otf`;
  const [family, weight] = face.split('_');
  return `/fonts/${kebab(family)}-${parseInt(weight, 10)}-latin.woff2`;
}

function linkType(venue: VenueId, licensedFaces: readonly string[]): LinkType {
  const licensed = licensedLinkTypes[venue];
  const allHere =
    licensed &&
    facesOf(licensed).every((face) => !isLicensed(face) || licensedFaces.includes(face));
  return allHere ? licensed : linkTypes[venue];
}

const familyList = ({ face, missingSignsFrom }: PartType) =>
  [face, missingSignsFrom]
    .flatMap((name) => (name ? [`'${name}'`] : []))
    .concat('system-ui', 'sans-serif')
    .join(', ');

export function linkTypeCss(venue: VenueId, licensedFaces: readonly string[]): string {
  const type = linkType(venue, licensedFaces);
  const fontFaces = facesOf(type).map(
    (face) =>
      `@font-face { font-family: '${face}'; font-weight: 100 900; font-display: swap; src: url('${fontPath(face)}'); }`,
  );
  const vars = PARTS.flatMap((part) => {
    const { size, tracking, drop } = type[part];
    return [
      `--${part}: ${size}px/${LINE_HEIGHTS[part]}px ${familyList(type[part])};`,
      tracking ? `--${part}-tracking: ${tracking}em;` : [],
      drop ? `--${part}-drop: ${drop}px;` : [],
    ].flat();
  });
  return [...fontFaces, `:root { ${vars.join(' ')} }`].join('\n');
}
