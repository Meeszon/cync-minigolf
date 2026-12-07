// The cup a ball drops into on a hole in one, as a Skia runtime shader: the App walkthrough's
// "flat" cup (hioPutt's cup(), style 'flat', band 0.6; "the HD one was too real"), drawn per pixel
// so it stays sharp at any size and costs one quad.
//
// Seen through the hole: a thin turf lip, a flat white band down to 0.6 ball radii, then dark.
// The near-left rim casts its shadow onto the white (a hard step to 72%). Round the hole, on the
// turf, a soft contact shadow; along its near edge a thin dark lip with a soft glow of light under
// it (a smooth falloff across the arc, wider outwards, fading out gradually towards its ends).
// The whole cup scales with the hole as it opens and shuts (the walkthrough draws one image and
// scales it), so the band and the halo grow with it.

import { HOLE_IN_ONE } from './hole-in-one';

/** The camera's tilt (sin, cos) and the key light in the ground's frame: the ball shader's. */
const S = 0.5;
const C = Math.sqrt(1 - S * S);
const LIGHT = [-0.55, 0.68, 0.48];
const LIGHT_GROUND = (() => {
  const v = [LIGHT[0], LIGHT[1] * S - LIGHT[2] * C, LIGHT[1] * C + LIGHT[2] * S];
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((x) => x / l);
})();

/** How far round the hole the cup's image reaches, in ball radii (its halo). */
export const CUP_MARGIN = 1.25;
/** How deep the white band reaches, in ball radii. */
export const CUP_BAND = 0.6;
/** The walkthrough built the cup for a 56 pt ball radius; its lip lines are in those units. */
const CUP_UNIT = 56;
/**
 * How many screen pixels every edge in the cup fades over (the hole's rim, its lip lines, the
 * band and the rim's shadow). Measured in pixels from the size the cup is drawn at, so it stays
 * as soft at any size (runtime shaders have no fwidth). The walkthrough's cup was a 3×3
 * supersampled image drawn scaled, which softens its edges about this much; one pixel read hard
 * on the phone's 3× screen.
 */
export const CUP_SOFT = 1.5;

const f = (x: number) => x.toFixed(6);

export function cupShaderSource(): string {
  return `
uniform float2 center;
uniform float radius;
uniform float scale;
uniform float pixelRatio;
uniform float3 turf;
uniform float4 lip;

const float R = ${f(HOLE_IN_ONE.radius)};
const float S = ${f(S)};
const float C = ${f(C)};
const float BAND = ${f(CUP_BAND)};
const float UNIT = ${f(CUP_UNIT)};
const float3 LW = float3(${LIGHT_GROUND.map(f).join(', ')});
const float PI = 3.14159265;
const float SOFT = ${f(CUP_SOFT)};

// 0 to 1 as v goes from -w/2 to w/2: an edge faded over w, smoothly at both ends.
float soft(float v, float w) {
  return smoothstep(-0.5 * w, 0.5 * w, v);
}

// How much of a line of width w along an ellipse arc covers this point (in the 56-unit cup).
float arcLine(float2 u, float2 axes, float w, float from, float to, float pixel) {
  float2 n = u / axes;
  float q = length(n);
  if (q < 1e-4) return 0.0;
  float2 g = float2(u.x / (axes.x * axes.x), u.y / (axes.y * axes.y)) / q;
  float d = (q - 1.0) / max(length(g), 1e-4);
  float cover = soft(w * 0.5 - abs(d), SOFT * pixel);
  float a = atan(u.y, u.x);
  float ends = smoothstep(from * PI - 0.02, from * PI + 0.02, a) *
    (1.0 - smoothstep(to * PI - 0.02, to * PI + 0.02, a));
  return cover * ends;
}

// A soft glow along an ellipse arc (in the 56-unit cup): a gaussian across it, falling off over
// inner towards the hole and outer away from it, faded in and out over taper (in turns of PI)
// at its ends. Never narrower than a pixel's softness, so it stays a glow when the cup is small.
float arcGlow(float2 u, float2 axes, float inner, float outer, float from, float to, float taper,
    float pixel) {
  float2 n = u / axes;
  float q = length(n);
  if (q < 1e-4) return 0.0;
  float2 g = float2(u.x / (axes.x * axes.x), u.y / (axes.y * axes.y)) / q;
  float d = (q - 1.0) / max(length(g), 1e-4);
  float w = max(d < 0.0 ? inner : outer, SOFT * pixel);
  float across = exp(-(d * d) / (w * w));
  float a = atan(u.y, u.x);
  float ends = smoothstep(from * PI, (from + taper) * PI, a) *
    (1.0 - smoothstep((to - taper) * PI, to * PI, a));
  return across * ends;
}

half4 main(float2 xy) {
  float k = radius * scale;
  if (k <= 0.0) return half4(0.0);
  // In ball radii at full size, screen axes (y down); then on the ground (far is +y).
  float2 d = (xy - center) / k;
  float gx = d.x;
  float gy = -d.y / S;
  float rho = length(float2(gx, gy));
  float px = 1.0 / (k * pixelRatio);

  // The far wall seen through this point: how deep, and whether the rim shades it.
  float t = (sqrt(max(0.0, R * R - gx * gx)) - gy) / C;
  float h = S * t;
  float dh = px / C;
  float wy = gy + C * t;
  float tau = h / LW.z;
  float lit = R - length(float2(gx + tau * LW.x, wy + tau * LW.y));
  float shade = mix(0.72, 1.0, soft(lit, SOFT * px));
  float3 col = mix(turf * shade, float3(0.95, 0.96, 0.94) * shade, soft(h - 0.08, SOFT * dh));
  col = mix(col, float3(0.07, 0.09, 0.08), soft(h - BAND, SOFT * dh));

  // Round the hole: a soft contact shadow where the edge drops away.
  float e = max(0.0, rho - R);
  float halo = 0.38 * exp(-e / 0.06) + 0.10 * exp(-e / 0.4);
  // The hole's edge, a pixel soft (the ellipse is squashed, so its edge moves slower in y).
  float2 dir = rho > 1e-4 ? float2(gx, gy) / rho : float2(1.0, 0.0);
  float edgeScale = length(float2(dir.x, S * dir.y));
  float inside = soft((R - rho) * edgeScale, SOFT * px);
  half4 res = mix(half4(0.0, 0.0, 0.0, half(halo)), half4(half3(col), 1.0), half(inside));

  // The near edge: a thin dark lip, and turf catching the light just under it, as a soft glow
  // (kept off the hole itself).
  float2 u = (xy - center) / (radius * scale / UNIT);
  float pu = 1.0 / (pixelRatio * radius * scale / UNIT);
  float2 axes = float2(R * UNIT, R * UNIT * S);
  float dark = 0.35 * arcLine(u, axes, 1.2, 0.08, 0.92, pu);
  res = res * half(1.0 - dark) + half4(0.0, 0.0, 0.0, half(dark));
  float light = 0.75 * lip.a * (1.0 - inside) *
    arcGlow(u - float2(0.0, 1.0), axes, 0.45, 1.1, 0.08, 0.92, 0.28, pu);
  res = res * half(1.0 - light) + half4(half3(lip.rgb * light), half(light));
  return res;
}
`;
}
