import type { TextStyle } from 'react-native';

import type { FontWeight, Typeface, Venue, WebFontFace } from '@/venue/types';

import { setWebMetrics } from './font-metrics';

const stylesheets = new Map<string, Promise<void>>();

function linkStylesheet(href: string): Promise<void> {
  let linked = stylesheets.get(href);
  if (!linked) {
    linked = new Promise<void>((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error(`${href} did not load`));
      document.head.appendChild(link);
    });
    stylesheets.set(href, linked);
  }
  return linked;
}

function fontQuery({ family, weight }: WebFontFace): string {
  return `${weight} 1em "${family}"`;
}

const MEASURE_SIZE = 1000;

function measureFace(face: WebFontFace): void {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return;
  context.font = `${face.weight} ${MEASURE_SIZE}px "${face.family}"`;
  const { fontBoundingBoxAscent, fontBoundingBoxDescent, actualBoundingBoxAscent } =
    context.measureText('H');
  setWebMetrics(face, {
    ascender: fontBoundingBoxAscent / MEASURE_SIZE,
    descender: fontBoundingBoxDescent / MEASURE_SIZE,
    capHeight: actualBoundingBoxAscent / MEASURE_SIZE,
  });
}

/** Links the venue's web font kit and resolves whether all its faces arrived. */
export function loadWebFonts(venue: Venue): Promise<boolean> {
  const kit = venue.brand.webFontKit;
  const all = Object.values(venue.brand.type).flatMap((type) => Object.values(type.webFaces ?? {}));
  const faces = [...new Map(all.map((face) => [fontQuery(face), face])).values()];
  if (kit === undefined || faces.length === 0) return Promise.resolve(false);
  return linkStylesheet(kit)
    .then(() => Promise.all(faces.map((face) => document.fonts.load(fontQuery(face)))))
    .then(
      (loaded) => {
        const ready = loaded.every((found) => found.some((face) => face.status === 'loaded'));
        if (ready) faces.forEach(measureFace);
        return ready;
      },
      () => false,
    );
}

/** The kit's face first, the bundled stand-in after it should the kit go missing. */
export function webFontStyle(
  typeface: Typeface,
  weight: FontWeight,
  fallback: string,
): TextStyle | undefined {
  const webFace = typeface.webFaces?.[weight];
  if (!webFace) return undefined;
  return { fontFamily: `${webFace.family}, ${fallback}`, fontWeight: `${webFace.weight}` };
}
