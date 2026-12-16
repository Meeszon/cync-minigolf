import type { TextStyle } from 'react-native';

import type { Typeface, Venue, WebFontFace } from '@/venue/types';

import { setWebLineBox } from './font-metrics';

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

function measureLineBox(face: WebFontFace): void {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return;
  context.font = `${face.weight} ${MEASURE_SIZE}px "${face.family}"`;
  const { fontBoundingBoxAscent, fontBoundingBoxDescent } = context.measureText('H');
  setWebLineBox(
    face.family,
    fontBoundingBoxAscent / MEASURE_SIZE,
    fontBoundingBoxDescent / MEASURE_SIZE,
  );
}

/** Links the venue's web font kit and resolves whether all its faces arrived. */
export function loadWebFonts(venue: Venue): Promise<boolean> {
  const kit = venue.brand.webFontKit;
  const faces = Object.values(venue.brand.type).flatMap((type) => type.webFace ?? []);
  if (kit === undefined || faces.length === 0) return Promise.resolve(false);
  return linkStylesheet(kit)
    .then(() => Promise.all(faces.map((face) => document.fonts.load(fontQuery(face)))))
    .then(
      (loaded) => {
        const ready = loaded.every((found) => found.some((face) => face.status === 'loaded'));
        if (ready) faces.forEach(measureLineBox);
        return ready;
      },
      () => false,
    );
}

/** The kit's face first, the bundled stand-in after it should the kit go missing. */
export function webFontStyle(typeface: Typeface, fallback: string): TextStyle | undefined {
  const { webFace } = typeface;
  if (!webFace) return undefined;
  return { fontFamily: `${webFace.family}, ${fallback}`, fontWeight: `${webFace.weight}` };
}
