import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The app's TypeScript imports leave out the .ts extension that Node needs.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!specifier.startsWith('.') || !context.parentURL?.endsWith('.ts')) throw error;
      return nextResolve(`${specifier}.ts`, context);
    }
  },
});

const { ballShaderSource } = await import('../src/components/ball/ball-shader.ts');
const { DIMPLE_MAP_HEIGHT, DIMPLE_MAP_WIDTH, dimpleCentres, dimpleRadius } =
  await import('../src/components/ball/dimples.ts');
const { PRINT_PIXELS, printLayout } = await import('../src/components/ball/print-layout.ts');
const { ballRotation } = await import('../src/components/ball/sphere.ts');
const { colorsOf } = await import('../src/domain/ball-colors.ts');
const { venueLooks } = await import('../src/venue/looks.ts');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, process.argv[2] ?? 'public');
const require = createRequire(import.meta.url);
const CanvasKit = await require('canvaskit-wasm/bin/full/canvaskit.js')({
  locateFile: (file) => resolve(root, 'node_modules/canvaskit-wasm/bin/full', file),
});

const MARKS = {
  par: { size: 0.62, stroke: 2.6 },
  cync: { size: 0.56, stroke: 4 },
  tapins: { size: 0.54, stroke: 5 },
  sandvalley: { size: 0.62, stroke: 0.6 },
};

const DENSITY = 3;
const SUPERSAMPLE = 4;
const QUALITY = 64;

const PICK = [
  { color: 'Blue', turn: { yaw: -0.5, pitch: 0.12, roll: 0.22 } },
  { color: 'Purple', turn: { yaw: -0.2, pitch: 0.1, roll: 0.12 } },
  { color: 'Orange', turn: { yaw: 0.42, pitch: 0.1, roll: -0.2 } },
];
const PICK_SIZE = 40;

const effect = CanvasKit.RuntimeEffect.Make(ballShaderSource(dimpleRadius(dimpleCentres().length)));
if (!effect) throw new Error('The ball shader did not compile.');

const { Clamp } = CanvasKit.TileMode;
const { None } = CanvasKit.MipmapMode;
const child = (image, filter) => image.makeShaderOptions(Clamp, Clamp, filter, None);
const dimples = child(
  CanvasKit.MakeImageFromEncoded(readFileSync(resolve(root, 'assets/ball/dimples.png'))),
  CanvasKit.FilterMode.Nearest,
);

function drawn(width, height, draw) {
  const surface = CanvasKit.MakeSurface(width, height);
  const canvas = surface.getCanvas();
  canvas.clear(CanvasKit.TRANSPARENT);
  draw(canvas);
  const image = surface.makeImageSnapshot();
  surface.delete();
  return image;
}

function inkPaint(stroke = 0) {
  const paint = new CanvasKit.Paint();
  paint.setColor(CanvasKit.WHITE);
  paint.setAntiAlias(true);
  if (stroke > 0) {
    paint.setStyle(CanvasKit.PaintStyle.Stroke);
    paint.setStrokeJoin(CanvasKit.StrokeJoin.Round);
    paint.setStrokeWidth(stroke);
  }
  return paint;
}

const printOf = (draw) =>
  child(drawn(PRINT_PIXELS, PRINT_PIXELS, draw), CanvasKit.FilterMode.Linear);

const noPrint = printOf(() => {});

const markPrint = (mark) =>
  printOf((canvas) => {
    const { scale, centreX, centreY } = printLayout(mark);
    canvas.translate(PRINT_PIXELS / 2, PRINT_PIXELS / 2);
    canvas.scale(scale, scale);
    canvas.translate(-centreX, -centreY);
    for (const { d, evenOdd } of mark.paths) {
      const path = CanvasKit.Path.MakeFromSVGString(d);
      if (evenOdd) path.setFillType(CanvasKit.FillType.EvenOdd);
      canvas.drawPath(path, inkPaint());
      if (mark.stroke > 0) canvas.drawPath(path, inkPaint(mark.stroke));
    }
  });

const turned = ({ yaw, pitch, roll }) =>
  ballRotation(new Array(9), yaw, pitch, roll, 0, 1, 0, 0, 0);

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

const uniforms = (values) =>
  Array.from(
    { length: effect.getUniformCount() },
    (_, i) => values[effect.getUniformName(i)],
  ).flat();

function drawBall(canvas, { x, y, size, rotation, color, prints }) {
  const radius = size / 2;
  const paint = new CanvasKit.Paint();
  paint.setShader(
    effect.makeShaderWithChildren(
      [
        ...uniforms({
          center: [x, y],
          radius,
          pixelRadius: radius,
          ballFromView: rotation,
          printColor: rgb(colorsOf(color).print),
          printScale: 1,
          flatness: 0,
          opacity: 1,
          sink: 1,
          hole: 0,
          dimpleSize: [DIMPLE_MAP_WIDTH, DIMPLE_MAP_HEIGHT],
          printPixels: PRINT_PIXELS,
        }),
      ],
      [dimples, ...prints],
    ),
  );
  canvas.drawRect(CanvasKit.XYWHRect(x - radius, y - radius, size, size), paint);
}

function sheet(name, size, balls) {
  const cell = size * DENSITY;
  const width = cell * balls.length;
  const large = drawn(width * SUPERSAMPLE, cell * SUPERSAMPLE, (canvas) => {
    canvas.scale(SUPERSAMPLE, SUPERSAMPLE);
    balls.forEach((ball, i) =>
      drawBall(canvas, {
        ...ball,
        x: (i + 0.5) * cell,
        y: cell / 2,
        size: cell - 1,
      }),
    );
  });
  const image = drawn(width, cell, (canvas) =>
    canvas.drawImageRectOptions(
      large,
      CanvasKit.XYWHRect(0, 0, width * SUPERSAMPLE, cell * SUPERSAMPLE),
      CanvasKit.XYWHRect(0, 0, width, cell),
      CanvasKit.FilterMode.Linear,
      CanvasKit.MipmapMode.Linear,
      null,
    ),
  );
  large.delete();
  const bytes = image.encodeToBytes(CanvasKit.ImageFormat.WEBP, QUALITY);
  writeFileSync(resolve(out, name), bytes);
  console.log(`${name} (${width} × ${cell}, ${bytes.length} bytes)`);
}

mkdirSync(out, { recursive: true });
for (const [venue, mark] of Object.entries(MARKS)) {
  const print = markPrint({ ...venueLooks[venue].mark, ...mark });
  sheet(
    `intro-pick-${venue}.webp`,
    PICK_SIZE,
    PICK.map(({ color, turn }) => ({
      color,
      rotation: turned(turn),
      prints: [print, noPrint],
    })),
  );
}
