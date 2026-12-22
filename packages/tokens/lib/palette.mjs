/**
 * Misty palette generator — Arco-style 10-step color ramps, dependency free.
 *
 * Step 6 is always the exact base color. Steps 1–5 lighten toward a soft tint
 * (step 1 ≈ background wash), steps 7–10 darken toward a deep shade (step 10 ≈
 * text-strength). Interpolation happens in OKLCH so perceived lightness moves
 * evenly across hues, and chroma is reduced until every step fits in sRGB.
 *
 * Runs in Node (token build, contrast check) and in the browser (lab calibrator).
 */

const L_MAX = 0.975; // lightness of step 1
const L_MIN = 0.26; // lightness of step 10

/* ---------- sRGB <-> OKLCH ---------- */

function toLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function fromLinear(c) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

/**
 * @param {string} hex
 * @returns {number[]} red, green and blue, 0..255
 */
export function hexToRgb(hex) {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Invalid hex color: ${hex}`);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * @param {number[]} rgb - 0..255
 * @returns {string}
 */
export function rgbToHex([r, g, b]) {
  return `#${[r, g, b]
    .map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();
}

function rgbToOklch([r8, g8, b8]) {
  const r = toLinear(r8 / 255);
  const g = toLinear(g8 / 255);
  const b = toLinear(b8 / 255);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;

  return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}

/** Returns gamma-encoded sRGB channels in 0..1 (may fall outside the gamut). */
function oklchToSrgbUnit({ l: L, c, h }) {
  const hr = (h * Math.PI) / 180;
  const A = c * Math.cos(hr);
  const B = c * Math.sin(hr);

  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;

  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

const inGamut = (rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** Converts OKLCH to hex, lowering chroma (binary search) until it fits sRGB. */
function oklchToHex(color) {
  let rgb = oklchToSrgbUnit(color);
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = color.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToSrgbUnit({ ...color, c: mid }))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToSrgbUnit({ ...color, c: lo });
  }
  return rgbToHex(rgb.map((v) => v * 255));
}

/* ---------- Palette ---------- */

/**
 * Generates a 10-step ramp from a base color.
 * @param {string} baseHex - e.g. "#5B5CE6"; becomes step 6.
 * @returns {string[]} 10 uppercase hex colors, index 0 = step 1.
 */
export function generatePalette(baseHex) {
  const base = rgbToOklch(hexToRgb(baseHex));
  const steps = [];

  for (let step = 1; step <= 10; step++) {
    if (step === 6) {
      steps.push(rgbToHex(hexToRgb(baseHex)));
      continue;
    }

    let l;
    let c;
    let h = base.h;

    if (step < 6) {
      // t: 1 at step 1 → 0.2 at step 5
      const t = (6 - step) / 5;
      l = base.l + (L_MAX - base.l) * t ** 0.85;
      c = base.c * (1 - 0.86 * t ** 0.8);
      h = base.h - 4 * t; // a hint of hue drift keeps tints from looking flat
    } else {
      // t: 0.25 at step 7 → 1 at step 10
      const t = (step - 6) / 4;
      l = base.l - (base.l - L_MIN) * t;
      c = base.c * (1 - 0.32 * t);
      h = base.h + 3 * t;
    }

    steps.push(oklchToHex({ l, c, h }));
  }

  return steps;
}

/* ---------- Contrast helpers (WCAG 2.x) ---------- */

/**
 * @param {number[]} rgb - 0..255
 * @returns {number}
 */
export function relativeLuminance([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => toLinear(v / 255));
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

/**
 * @param {number[]} rgbA
 * @param {number[]} rgbB
 * @returns {number} 1..21
 */
export function contrastRatio(rgbA, rgbB) {
  const a = relativeLuminance(rgbA);
  const b = relativeLuminance(rgbB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Alpha-composites `top` (with alpha 0..1) over an opaque `bottom`.
 * @param {number[]} top
 * @param {number} alpha
 * @param {number[]} bottom
 * @returns {number[]}
 */
export function composite(top, alpha, bottom) {
  return top.map((v, i) => v * alpha + bottom[i] * (1 - alpha));
}
