import type { VenueId } from '../../src/venue/types';

const LINE_HEIGHTS = { title: 41, line: 23, step: 27.4, button: 27.4 };

type Part = keyof typeof LINE_HEIGHTS;

interface PartType {
  face: string;
  size: number;
  tracking?: number;
  drop?: number;
  missingSignsFrom?: string;
}

interface LinkType extends Record<Part, PartType> {
  figures: Part;
}

const unboundedLexend: LinkType = {
  title: { face: 'Unbounded_600SemiBold', size: 30, tracking: -0.016 },
  line: { face: 'Lexend_400Regular', size: 19 },
  step: { face: 'Lexend_500Medium', size: 22.5 },
  button: { face: 'Unbounded_400Regular', size: 20 },
  figures: 'title',
};

export const linkTypes: Readonly<Record<VenueId, LinkType>> = {
  par: unboundedLexend,
  cync: unboundedLexend,
  sandvalley: {
    title: { face: 'DMSerifDisplay_400Regular', size: 38 },
    line: { face: 'HankenGrotesk_400Regular', size: 20 },
    step: { face: 'HankenGrotesk_600SemiBold', size: 24 },
    button: { face: 'Rubik_500Medium', size: 23 },
    figures: 'button',
  },
  tapins: {
    title: { face: 'Fraunces_600SemiBold', size: 34, tracking: 0.035 },
    line: { face: 'HankenGrotesk_700Bold', size: 20 },
    step: { face: 'HankenGrotesk_800ExtraBold', size: 24 },
    button: { face: 'HankenGrotesk_800ExtraBold', size: 24, tracking: 0.025 },
    figures: 'title',
  },
};

const areaExtrabold = {
  face: 'AreaNormal-Extrabold',
  size: 22,
  missingSignsFrom: 'HankenGrotesk_800ExtraBold',
};

export const licensedLinkTypes: Readonly<Partial<Record<VenueId, LinkType>>> = {
  tapins: {
    title: { face: 'NewKansas-SemiBold', size: 34, tracking: 0.035, drop: 3 },
    line: { face: 'AreaNormal-Bold', size: 18.5 },
    step: areaExtrabold,
    button: { ...areaExtrabold, tracking: 0.025 },
    figures: 'title',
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
  return [
    ...fontFaces,
    `:root { ${vars.join(' ')} --type: ${familyList(type[type.figures])}; }`,
  ].join('\n');
}
