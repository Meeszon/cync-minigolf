import { Skia, type SkImage, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { Image } from 'react-native';

import { devTime } from '@/dev/timing';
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
  /** The cup a ball drops into on a hole in one, and its venue colours. */
  cupEffect: SkRuntimeEffect;
  /** The turf edge round an open cup, and the line of light along its near lip. */
  cupEdge: string;
  cupLip: string;
}

let effect: SkRuntimeEffect | null = null;

/** The ball's runtime effect, compiled once. */
export function ballEffect(): SkRuntimeEffect {
  if (!effect) {
    effect = devTime('ball shader compiled', () =>
      Skia.RuntimeEffect.Make(ballShaderSource(dimpleRadius(dimpleCentres().length))),
    );
    if (!effect) throw new Error('The ball shader did not compile.');
  }
  return effect;
}

let cup: SkRuntimeEffect | null = null;

/** The cup's runtime effect, compiled once. */
export function cupEffect(): SkRuntimeEffect {
  if (!cup) {
    cup = devTime('cup shader compiled', () => Skia.RuntimeEffect.Make(cupShaderSource()));
    if (!cup) throw new Error('The cup shader did not compile.');
  }
  return cup;
}

const printCache = new WeakMap<VenueBall, { print: SkImage; seatPrint: SkImage }>();

function venuePrints(ball: VenueBall) {
  let prints = printCache.get(ball);
  if (!prints) {
    prints = devTime('ball prints drawn', () => ({
      print: makePrintImage(ball.mark),
      seatPrint: makePrintImage(ball.seatMark),
    }));
    printCache.set(ball, prints);
  }
  return prints;
}

const DIMPLES = require('../../../assets/ball/dimples.png');

/** The dimple map, decoded once for the whole app. */
let dimples: SkImage | null = null;
let dimplesLoading: Promise<SkImage> | null = null;

function loadDimples(): Promise<SkImage> {
  if (!dimplesLoading) {
    const started = Date.now();
    const source = Image.resolveAssetSource(DIMPLES);
    if (!source) throw new Error('assets/ball/dimples.png is missing.');
    dimplesLoading = Skia.Data.fromURI(source.uri).then((data) => {
      const image = Skia.Image.MakeImageFromEncoded(data);
      if (!image) throw new Error('assets/ball/dimples.png did not decode.');
      if (image.width() !== 2 * DIMPLE_MAP_WIDTH || image.height() !== DIMPLE_MAP_HEIGHT) {
        throw new Error('assets/ball/dimples.png is out of date: run `npm run ball:dimples`.');
      }
      if (__DEV__) console.log(`[timing] ball dimples loaded: ${Date.now() - started} ms`);
      dimples = image;
      return image;
    });
  }
  return dimplesLoading;
}

/**
 * Gets everything the balls need ready ahead of time (the shader, the venue's prints, the dimple
 * map), so the first screen with balls draws them on its first frame. Call it while nothing
 * else is going on, e.g. once Join a round is up.
 */
export function preloadBallArt(venue: Venue): Promise<void> {
  ballEffect();
  cupEffect();
  venuePrints(venue.brand.ball);
  return Promise.all([loadDimples(), loadGlyphFont(venue)]).then(() => undefined);
}

/**
 * The dimple map and the venue's glyph font (counts and initials on the dial's balls), both
 * loaded. A font that fails still settles: the balls then show logos.
 */
function loadArt(venue: Venue): Promise<SkImage> {
  return Promise.all([loadDimples(), loadGlyphFont(venue)]).then(([image]) => image);
}

/**
 * The art for the current venue's balls. Ready at once when it was preloaded; otherwise null
 * until the dimple map and the venue's glyph font have loaded (so a ball never shows its logo for
 * want of the font, e.g. right after a relaunch into the round, or just after a venue switch).
 * Call it outside the Skia canvas and pass it to each `Ball`: React context does not reach inside
 * a canvas.
 */
export function useBallArt(): BallArt | null {
  const venue = useVenue();
  const ready = () => (dimples && glyphFontSettled(venue) ? venue : null);
  // The venue whose dimples and glyph font are loaded.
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
