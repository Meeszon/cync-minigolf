// The golf ball as a Skia runtime shader (SkSL): drawn per pixel, so it is perfectly round and
// sharp at any size. Rebuilt from the App walkthrough's WebGL ball (golfBall3D):
// - 362 dimples, each a round bowl; the surface normal comes from the carved height.
// - Studio light: soft key light top left, sky and ground ambient, a glossy coat with a softbox
//   reflection, dimple occlusion, a filmic (ACES) tone map.
// - The print (the venue's mark in the ball's colour) sits on the ball's front, in the ball's own
//   frame, so it turns with the ball and is shaded by the dimples.
// - Flat: the flat seat ball (a CSS radial gradient in the walkthrough) the 3D ball turns into.
// - The cup: when a hole is open under the ball and it sinks, the near rim hides what is below
//   the ground, and it gets darker deeper down.

import { PRINT_REACH } from './sphere';

/** The camera over the green on Hole in one: sin and cos of its tilt (30 degrees). */
const CAM_S = 0.5;
const CAM_C = Math.sqrt(1 - CAM_S * CAM_S);

/** The key light, in view space; the same light in the ground's frame, for the cup. */
const LIGHT = [-0.55, 0.68, 0.48];
const LIGHT_GROUND = (() => {
  const v = [LIGHT[0], LIGHT[1] * CAM_S - LIGHT[2] * CAM_C, LIGHT[1] * CAM_C + LIGHT[2] * CAM_S];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((x) => x / l);
})();

const f = (x: number) => x.toFixed(6);

/**
 * The SkSL source. `dimpleRadius` is the bowl radius for the dimple map in use.
 *
 * Children: `dimples` (the lookup map, see dimples.ts), `print` and `seatPrint` (white masks of
 * the venue's ball mark and seat mark, `printPixels` square, covering ±PRINT_REACH × printScale
 * of the ball's front).
 *
 * `ballFromView` is the ball's turn M (sphere.ts), uploaded row-major: read column-major by
 * SkSL, the matrix is Mᵀ, which takes view space to the ball's frame.
 */
export function ballShaderSource(dimpleRadius: number): string {
  return `
uniform shader dimples;
uniform shader print;
uniform shader seatPrint;

uniform float2 center;
uniform float radius;
uniform float pixelRadius;
uniform float3x3 ballFromView;
uniform float3 printColor;
uniform float printScale;
uniform float flatness;
uniform float opacity;
uniform float sink;
uniform float hole;
uniform float2 dimpleSize;
uniform float printPixels;

const float PI = 3.14159265;
const float RB = ${f(dimpleRadius)};
const float DEPTH = 0.026;
const float REACH = ${f(PRINT_REACH)};
const float CAM_S = ${f(CAM_S)};
const float CAM_C = ${f(CAM_C)};
const float3 LIGHT_GROUND = float3(${LIGHT_GROUND.map(f).join(', ')});

float3 dimpleCentre(float3 p, float side) {
  float u = atan(p.z, p.x) / (2.0 * PI) + 0.5;
  float v = acos(clamp(p.y, -1.0, 1.0)) / PI;
  float2 t = clamp(floor(float2(u, v) * dimpleSize), float2(0.0), dimpleSize - 1.0);
  half4 c = dimples.eval(float2(t.x + side * dimpleSize.x + 0.5, t.y + 0.5));
  return normalize(float3(c.rgb) * 2.0 - 1.0);
}

// Each dimple is a round bowl; neighbouring bowls overlap, so the surface is the deepest bowl at
// each point, and a smooth max of the two rounds off the ridge between them.
float carved(float3 p) {
  float a = length(p - dimpleCentre(p, 0.0)) / RB;
  float b = length(p - dimpleCentre(p, 1.0)) / RB;
  float q1 = max(0.0, 1.0 - a * a);
  float q2 = max(0.0, 1.0 - b * b);
  float hh = max(0.25 - abs(q1 - q2), 0.0) / 0.25;
  return -DEPTH * (max(q1, q2) + hh * hh * 0.0625);
}

float3 aces(float3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

half4 main(float2 xy) {
  float2 q = (xy - center) / radius;
  q.y = -q.y;
  float r2 = dot(q, q);
  float r = sqrt(r2);
  float edge = 1.0 - smoothstep(1.0 - 1.6 / pixelRadius, 1.0, r);
  if (edge <= 0.0) {
    return half4(0.0);
  }
  float3 N = float3(q, sqrt(max(0.0, 1.0 - r2)));
  float3 o = normalize(ballFromView * N);

  // The carved surface's normal, from the height a little to each side.
  float3 tx = normalize(cross(o, abs(o.y) < 0.9 ? float3(0.0, 1.0, 0.0) : float3(1.0, 0.0, 0.0)));
  float3 ty = cross(o, tx);
  float e = 0.7 / pixelRadius;
  float h0 = carved(o);
  float hx = carved(normalize(o + tx * e));
  float hy = carved(normalize(o + ty * e));
  float3 m = o - (tx * ((hx - h0) / e) + ty * ((hy - h0) / e));
  float3 n = normalize(float3(dot(ballFromView[0], m), dot(ballFromView[1], m), dot(ballFromView[2], m)));

  float cav = clamp(-h0 / DEPTH, 0.0, 1.0);
  float3 V = float3(0.0, 0.0, 1.0);
  float3 L = normalize(float3(-0.55, 0.68, 0.48));
  float nl = dot(n, L);
  float ndl = max(nl, 0.0);
  float dif = max((nl + 0.2) / 1.2, 0.0);
  float amb = mix(0.16, 0.44, 0.5 + 0.5 * n.y);
  float ao = 1.0 - 0.25 * cav;
  float base = 0.9 * (dif * 1.3 + amb) * ao;
  float nv = max(dot(n, V), 0.0);
  float3 H = normalize(L + V);
  float nh = max(dot(n, H), 0.0);
  float a1 = 0.0256;
  float d1 = nh * nh * (a1 - 1.0) + 1.0;
  float a2 = 0.2025;
  float d2 = nh * nh * (a2 - 1.0) + 1.0;
  float D = 2.0 * a1 / (PI * d1 * d1) + 0.4 * a2 / (PI * d2 * d2);
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(H, V), 0.0), 5.0);
  float spec = D * F * ndl * 0.25;
  float3 Rf = reflect(-V, n);
  float Fe = 0.04 + 0.96 * pow(1.0 - nv, 5.0);
  float box = smoothstep(0.8, 0.97, dot(Rf, normalize(float3(-0.55, 0.72, 0.42))));
  float env = (0.3 + 0.55 * (0.5 + 0.5 * Rf.y) + 2.0 * box) * Fe * 0.3 * ao;

  // The print, on the ball's front. Both marks are sampled; flatness blends the 3D ball's mark
  // into the seat ball's.
  float reach = REACH * printScale;
  float2 uv = o.xy / reach * 0.5 + 0.5;
  float onPrint = (o.z > 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? 1.0 : 0.0;
  float2 pc = clamp(float2(uv.x, 1.0 - uv.y), 0.0, 1.0) * printPixels;
  float ink = onPrint * mix(float(print.eval(pc).a), float(seatPrint.eval(pc).a), flatness);

  float3 printLinear = pow(printColor, float3(2.2));
  float3 albedo = mix(float3(0.985, 0.99, 1.0), printLinear, ink);
  float3 col = pow(aces(base * albedo + spec + env), float3(1.0 / 2.2));

  // The flat seat ball: radial-gradient(circle at 40% 22%, #FFF 0%, #F6F8F7 45%, #D5DED8 100%),
  // a faint inset shade at the bottom, and the print laid flat on top.
  if (flatness > 0.0) {
    float t = clamp(length(q - float2(-0.2, 0.56)) / 1.9687, 0.0, 1.0);
    float3 c1 = float3(0.9647, 0.9725, 0.9686);
    float3 c2 = float3(0.8353, 0.8706, 0.8471);
    float3 fl = t < 0.45 ? mix(float3(1.0), c1, t / 0.45) : mix(c1, c2, (t - 0.45) / 0.55);
    float inset = smoothstep(0.86, 1.14, length(q - float2(0.0, 0.143)));
    fl = mix(fl, float3(0.0, 0.196, 0.078), 0.08 * inset);
    fl = mix(fl, printColor, ink);
    col = mix(col, fl, flatness);
  }

  // Sinking into an open hole: what is below the ground shows only through the hole, and gets
  // darker deeper down, with the rim's shadow on it.
  float seen = 1.0;
  if (hole > 0.0) {
    float px = q.x;
    float py = q.y * CAM_S - N.z * CAM_C;
    float pz = sink + q.y * CAM_C + N.z * CAM_S;
    if (pz < 0.0) {
      float tau = -pz / CAM_S;
      seen = clamp((hole - length(float2(px, py - tau * CAM_C))) * pixelRadius + 0.5, 0.0, 1.0);
      float deep = -pz;
      float tl = deep / LIGHT_GROUND.z;
      float lit = smoothstep(-0.08, 0.08, hole - length(float2(px + tl * LIGHT_GROUND.x, py + tl * LIGHT_GROUND.y)));
      float occl = 1.0 / ((1.0 + 0.6 * deep) * (1.0 + 0.6 * deep));
      col *= occl * (0.5 + 0.5 * lit);
    }
  }

  float alpha = edge * seen * opacity;
  return half4(half3(col * alpha), half(alpha));
}
`;
}

/** The ground point under a ball sits this many radii below its centre on screen (the cup's centre). */
export const CUP_DROP = CAM_C;
/** The cup's ellipse is this squashed (seen at the camera's tilt). */
export const CUP_SQUASH = CAM_S;
/** How deep the cup's white band reaches, in ball radii. */
export const CUP_BAND = 0.6;
