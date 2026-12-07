import { Skia, type SkImage, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { Image } from 'react-native';

import { useVenue } from '@/theme/theme-provider';
import type { Venue, VenueBall } from '@/venue/types';

import { ballShaderSource } from './ball-shader';
import { cupShaderSource } from './cup-shader';
import { DIMPLE_MAP_HEIGHT, DIMPLE_MAP_WIDTH, dimpleCentres, dimpleRadius } from './dimples';
import { glyphFontSettled, loadGlyphFont } from './glyphs';
import { makePrintImage } from './prints';

/** What every ball on a canvas shares: the shader, the dimple map and the venue's prints. */
export interface BallArt {
  effect: SkRuntimeEffect;
  dimples: SkImage;
  print: SkImage;
  seatPrint: SkImage;
  cupEffect: SkRuntimeEffect;
  cupEdge: string;
  cupLip: string;
}

let effect: SkRuntimeEffect | null = null;

export function ballEffect(): SkRuntimeEffect {
  if (!effect) {
    effect = Skia.RuntimeEffect.Make(ballShaderSource(dimpleRadius(dimpleCentres().length)));
    if (!effect) throw new Error('The ball shader did not compile.');
  }
  return effect;
}

let cup: SkRuntimeEffect | null = null;

export function cupEffect(): SkRuntimeEffect {
  if (!cup) {
    cup = Skia.RuntimeEffect.Make(cupShaderSource());
    if (!cup) throw new Error('The cup shader did not compile.');
  }
  return cup;
}

const printCache = new WeakMap<VenueBall, { print: SkImage; seatPrint: SkImage }>();

function venuePrints(ball: VenueBall) {
  let prints = printCache.get(ball);
  if (!prints) {
    prints = { print: makePrintImage(ball.mark), seatPrint: makePrintImage(ball.seatMark) };
    printCache.set(ball, prints);
  }
  return prints;
}

const DIMPLES = require('../../../assets/ball/dimples.png');

let dimples: SkImage | null = null;
let dimplesLoading: Promise<SkImage> | null = null;

function loadDimples(): Promise<SkImage> {
  if (!dimplesLoading) {
    const source = Image.resolveAssetSource(DIMPLES);
    if (!source) throw new Error('assets/ball/dimples.png is missing.');
    dimplesLoading = Skia.Data.fromURI(source.uri).then((data) => {
      const image = Skia.Image.MakeImageFromEncoded(data);
      if (!image) throw new Error('assets/ball/dimples.png did not decode.');
      if (image.width() !== 2 * DIMPLE_MAP_WIDTH || image.height() !== DIMPLE_MAP_HEIGHT) {
        throw new Error('assets/ball/dimples.png is out of date: run `npm run ball:dimples`.');
      }
      dimples = image;
      return image;
    });
  }
  return dimplesLoading;
}

/** So the first screen with balls draws them on its first frame. Call it while the app is idle. */
export function preloadBallArt(venue: Venue): Promise<void> {
  ballEffect();
  cupEffect();
  venuePrints(venue.brand.ball);
  return Promise.all([loadDimples(), loadGlyphFont(venue)]).then(() => undefined);
}

// A font that fails still settles: the balls then show logos.
function loadArt(venue: Venue): Promise<SkImage> {
  return Promise.all([loadDimples(), loadGlyphFont(venue)]).then(([image]) => image);
}

/**
 * Null until the dimple map and glyph font have loaded, so a ball never shows its logo for want of
 * the font. Call it outside the Skia canvas: React context does not reach inside one.
 */
export function useBallArt(): BallArt | null {
  const venue = useVenue();
  const ready = () => (dimples && glyphFontSettled(venue) ? venue : null);
  const [loaded, setLoaded] = useState<Venue | null>(ready);
  const current = loaded === venue || ready() === venue;
  useEffect(() => {
    if (current) return;
    let live = true;
    void loadArt(venue).then(() => {
      if (live) setLoaded(venue);
    });
    return () => {
      live = false;
    };
  }, [current, venue]);
  const prints = useMemo(() => venuePrints(venue.brand.ball), [venue]);
  return useMemo(() => {
    if (!current || !dimples) return null;
    return {
      effect: ballEffect(),
      dimples,
      ...prints,
      cupEffect: cupEffect(),
      cupEdge: venue.brand.colors.cupEdge,
      cupLip: venue.brand.colors.cupLip,
    };
  }, [current, prints, venue]);
}
