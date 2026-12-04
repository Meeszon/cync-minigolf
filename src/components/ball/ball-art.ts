import { Skia, useImage, type SkImage, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { useVenue } from '@/theme/theme-provider';
import type { VenueBall } from '@/venue/types';

import { ballShaderSource } from './ball-shader';
import { DIMPLE_MAP_HEIGHT, DIMPLE_MAP_WIDTH, dimpleCentres, dimpleRadius } from './dimples';
import { makePrintImage } from './prints';

/** What every ball on a canvas shares: the shader, the dimple map and the venue's prints. */
export interface BallArt {
  effect: SkRuntimeEffect;
  dimples: SkImage;
  print: SkImage;
  seatPrint: SkImage;
  /** The turf edge round an open cup. */
  cupEdge: string;
}

let effect: SkRuntimeEffect | null = null;

/** The ball's runtime effect, compiled once. */
export function ballEffect(): SkRuntimeEffect {
  if (!effect) {
    effect = Skia.RuntimeEffect.Make(ballShaderSource(dimpleRadius(dimpleCentres().length)));
    if (!effect) throw new Error('The ball shader did not compile.');
  }
  return effect;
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

/**
 * The art for the current venue's balls. Null until the dimple map has loaded (a frame or two
 * after the first use). Call it outside the Skia canvas and pass it to each `Ball`: React context
 * does not reach inside a canvas.
 */
export function useBallArt(): BallArt | null {
  const venue = useVenue();
  const dimples = useImage(DIMPLES);
  const prints = useMemo(() => venuePrints(venue.brand.ball), [venue]);
  return useMemo(() => {
    if (!dimples) return null;
    if (dimples.width() !== 2 * DIMPLE_MAP_WIDTH || dimples.height() !== DIMPLE_MAP_HEIGHT) {
      throw new Error('assets/ball/dimples.png is out of date: run `npm run ball:dimples`.');
    }
    return { effect: ballEffect(), dimples, ...prints, cupEdge: venue.brand.colors.cupEdge };
  }, [dimples, prints, venue]);
}
