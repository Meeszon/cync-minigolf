import { FillType, PaintStyle, Skia, StrokeJoin, type SkImage } from '@shopify/react-native-skia';

import type { BallMark } from '@/venue/types';

import { PRINT_PIXELS, printLayout } from './print-layout';

/**
 * Draws a mark in white on a transparent square, once. The shader tints it with the ball's colour,
 * so one image serves every ball. A raster image, so it can be drawn on any thread's canvas.
 */
export function makePrintImage(mark: BallMark, pixels = PRINT_PIXELS): SkImage {
  const surface = Skia.Surface.Make(pixels, pixels);
  if (!surface) throw new Error('Could not make a surface for the ball print.');
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color('transparent'));

  const { scale, centreX, centreY } = printLayout(mark, pixels);
  canvas.save();
  canvas.translate(pixels / 2, pixels / 2);
  canvas.scale(scale, scale);
  canvas.translate(-centreX, -centreY);

  const fill = Skia.Paint();
  fill.setColor(Skia.Color('white'));
  fill.setAntiAlias(true);
  const stroke = fill.copy();
  stroke.setStyle(PaintStyle.Stroke);
  stroke.setStrokeJoin(StrokeJoin.Round);
  stroke.setStrokeWidth(mark.stroke);

  for (const { d, evenOdd } of mark.paths) {
    const parsed = Skia.Path.MakeFromSVGString(d);
    if (!parsed) throw new Error('A ball mark has invalid path data.');
    const path = Skia.PathBuilder.MakeFromPath(parsed)
      .setFillType(evenOdd ? FillType.EvenOdd : FillType.Winding)
      .build();
    // A stroke in the same colour thickens the mark's lines so it reads at ball size.
    if (mark.stroke > 0) canvas.drawPath(path, stroke);
    canvas.drawPath(path, fill);
  }
  canvas.restore();
  return surface.makeImageSnapshot();
}
