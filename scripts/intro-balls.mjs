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

const VENUES = {
  par: {
    mark: { size: 0.62, stroke: 2.6 },
    count: 'unbounded/800ExtraBold/Unbounded_800ExtraBold',
  },
  cync: { mark: { size: 0.56, stroke: 4 }, count: 'unbounded/800ExtraBold/Unbounded_800ExtraBold' },
  tapins: { mark: { size: 0.54, stroke: 5 }, count: 'fraunces/700Bold/Fraunces_700Bold' },
  sandvalley: { mark: { size: 0.62, stroke: 0.6 }, count: 'rubik/600SemiBold/Rubik_600SemiBold' },
};

const DENSITY = 3;
const SUPERSAMPLE = 4;
const QUALITY = 64;

const PICKED = { color: 'Purple', turn: { yaw: -0.2, pitch: 0.1, roll: 0.12 } };
const PICK = [
  { color: 'Blue', turn: { yaw: -0.5, pitch: 0.12, roll: 0.22 } },
  PICKED,
  { color: 'Orange', turn: { yaw: 0.42, pitch: 0.1, roll: -0.2 } },
];
const PICK_SIZE = 40;

const PUTT_SIZE = 30;
// Frames per third of the move; must match the page's roll keyframes.
const PUTT_STEPS = [22, 11, 5];
const PUTT_EASE = [0.3, 0.5, 0.2, 1];
const PUTT_AXIS = [-0.88, 0.24, -0.41];
// Short of half a turn on purpose: the 2 rests as a ball lies, not squared up to the page.
const PUTT_TURN = 0.945 * Math.PI;
const COUNT_PX = 460;

function twoPrints(source) {
  const swaps = [
    ['half4 main(float2 xy) {', 'uniform float3x3 secondPrint;\nhalf4 main(float2 xy) {'],
    [
      'float ink = onPrint * mix(float(print.eval(pc).a), float(seatPrint.eval(pc).a), flatness);',
      `float ink = onPrint * float(print.eval(pc).a);
  float3 o2 = secondPrint * o;
  float2 uv2 = o2.xy / reach * 0.5 + 0.5;
  if (o2.z > 0.0 && uv2.x > 0.0 && uv2.x < 1.0 && uv2.y > 0.0 && uv2.y < 1.0) {
    ink = max(ink, float(seatPrint.eval(float2(uv2.x, 1.0 - uv2.y) * printPixels).a));
  }`,
    ],
  ];
  return swaps.reduce((text, [from, to]) => {
    if (!text.includes(from)) throw new Error(`ball-shader.ts no longer has: ${from}`);
    return text.replace(from, to);
  }, source);
}

const effect = CanvasKit.RuntimeEffect.Make(
  twoPrints(ballShaderSource(dimpleRadius(dimpleCentres().length))),
);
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

const countPrint = (typeface, text) =>
  printOf((canvas) => {
    const font = new CanvasKit.Font(typeface, COUNT_PX);
    const [left, top, right, bottom] = font.getGlyphBounds(font.getGlyphIDs(text));
    canvas.drawText(
      text,
      (PRINT_PIXELS - left - right) / 2,
      (PRINT_PIXELS - top - bottom) / 2,
      inkPaint(),
      font,
    );
  });

const turned = ({ yaw = 0, pitch = 0, roll = 0 }, [x, y, z] = [1, 0, 0], angle = 0) =>
  ballRotation(new Array(9), yaw, pitch, roll, 0, x, y, z, angle);

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

const uniforms = (values) =>
  Array.from(
    { length: effect.getUniformCount() },
    (_, i) => values[effect.getUniformName(i)],
  ).flat();

function drawBall(canvas, { x, y, size, rotation, color, prints, second }) {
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
          secondPrint: second,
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

function eased(time, [x1, y1, x2, y2]) {
  const at = (s, a, b) => 3 * s * (1 - s) ** 2 * a + 3 * s * s * (1 - s) * b + s ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (at(middle, x1, x2) < time) low = middle;
    else high = middle;
  }
  return at(low, y1, y2);
}

const FRONT = turned({});
const puttTimes = PUTT_STEPS.flatMap((steps, third) =>
  Array.from({ length: steps }, (_, i) => (third + i / steps) / PUTT_STEPS.length),
).concat(1);

mkdirSync(out, { recursive: true });
for (const [venue, { mark, count }] of Object.entries(VENUES)) {
  const print = markPrint({ ...venueLooks[venue].mark, ...mark });
  sheet(
    `intro-pick-${venue}.webp`,
    PICK_SIZE,
    PICK.map(({ color, turn }) => ({
      color,
      rotation: turned(turn),
      prints: [print, noPrint],
      second: FRONT,
    })),
  );

  const typeface = CanvasKit.Typeface.MakeFreeTypeFaceFromData(
    readFileSync(resolve(root, `node_modules/@expo-google-fonts/${count}.ttf`)).buffer,
  );
  const prints = [countPrint(typeface, '1'), countPrint(typeface, '2')];
  sheet(
    `intro-putt-${venue}.webp`,
    PUTT_SIZE,
    puttTimes.map((time) => ({
      color: PICKED.color,
      rotation: turned({}, PUTT_AXIS, PUTT_TURN * eased(time, PUTT_EASE)),
      prints,
      second: turned({}, PUTT_AXIS, Math.PI),
    })),
  );
}
