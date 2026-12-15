/**
 * WCAG contrast check for Misty's translucent layers.
 *
 * Every text level is tested on every glass surface, composited over a set of
 * representative backdrops (the lab scenes, including their most saturated spot).
 * Run after `pnpm build` — reads dist/json/tokens.json.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hexToRgb, composite, contrastRatio } from '../lib/palette.mjs';

const tokens = JSON.parse(
  await readFile(fileURLToPath(new URL('../dist/json/tokens.json', import.meta.url)), 'utf8'),
);

/** Evaluates a CSS percentage expression such as `clamp(0%, calc(0.5 * 100% - 10%), 100%)` → 0.4 */
function evalPercent(expr) {
  const js = expr.replace(/%/g, '').replace(/calc/g, '');
  if (!/^[\d.\s+\-*/(),a-z]*$/.test(js) || /[a-z]/.test(js.replace(/clamp|min|max/g, ''))) {
    throw new Error(`Unsupported expression: ${expr}`);
  }
  const fn = new Function('clamp', 'min', 'max', `return (${js});`);
  return fn((lo, v, hi) => Math.min(hi, Math.max(lo, v)), Math.min, Math.max) / 100;
}

/** Parses `color-mix(in srgb, #rrggbb <pct>, transparent)` → { rgb, alpha } */
function parseGlass(value) {
  const m = value.match(/^color-mix\(in srgb, (#[0-9a-f]{6}) (.+), transparent\)$/i);
  if (!m) throw new Error(`Cannot parse surface: ${value}`);
  return { rgb: hexToRgb(m[1]), alpha: evalPercent(m[2]) };
}

const BACKDROPS = {
  white: '#FFFFFF',
  'neutral scene': '#E2E8F0',
  'sky scene (blue glow)': '#9FD3F2',
  'meadow scene (teal glow)': '#5ED3C1',
  'grid scene (blue disc)': '#82B6E4',
  'grid scene (amber disc)': '#DEA868',
};

const SURFACES = ['Surface1', 'Surface2', 'Surface3', 'SurfacePopup', 'SurfaceField'];

const RULES = [
  { token: 'Text1', min: 4.5 },
  { token: 'Text2', min: 4.5 },
  { token: 'Text3', min: 4.5, label: 'placeholder / tertiary' },
  { token: 'AccentText', min: 4.5 },
  { token: 'SuccessText', min: 4.5 },
  { token: 'WarningText', min: 4.5 },
  { token: 'DangerText', min: 4.5 },
  { token: 'InfoText', min: 4.5 },
];

let failures = 0;
let worst = { ratio: Infinity };

for (const rule of RULES) {
  const fg = hexToRgb(tokens[rule.token]);
  for (const surfaceName of SURFACES) {
    const surface = parseGlass(tokens[surfaceName]);
    for (const [bdName, bdHex] of Object.entries(BACKDROPS)) {
      const bg = composite(surface.rgb, surface.alpha, hexToRgb(bdHex));
      const ratio = contrastRatio(fg, bg);
      if (ratio < worst.ratio) worst = { ratio, rule: rule.token, surfaceName, bdName };
      if (ratio < rule.min) {
        failures++;
        console.log(
          `✘ ${rule.token.padEnd(12)} on ${surfaceName.padEnd(12)} over ${bdName.padEnd(26)} ${ratio.toFixed(2)} < ${rule.min}`,
        );
      }
    }
  }
}

// Badges: status text sits on its own translucent tint (light-2) over the glass.
const BADGES = [
  { text: 'AccentText', tint: 'AccentLight2' },
  { text: 'SuccessText', tint: 'SuccessLight2' },
  { text: 'WarningText', tint: 'WarningLight2' },
  { text: 'DangerText', tint: 'DangerLight2' },
  { text: 'InfoText', tint: 'InfoLight2' },
  { text: 'Text2', tint: 'Fill2' },
];
const BADGE_MIN = 4.5;
const resolveTint = (name) => {
  // e.g. "color-mix(in srgb, #5b5ce6 14%, transparent)"
  const m = tokens[name].match(/^color-mix\(in srgb, (#[0-9a-f]{6}) ([\d.]+)%, transparent\)$/i);
  if (!m) throw new Error(`Cannot parse tint ${name}: ${tokens[name]}`);
  return { rgb: hexToRgb(m[1]), alpha: Number(m[2]) / 100 };
};
let badgeChecks = 0;
for (const badge of BADGES) {
  const fg = hexToRgb(tokens[badge.text]);
  const tint = resolveTint(badge.tint);
  for (const surfaceName of ['Surface1', 'Surface2', 'Surface3']) {
    const surface = parseGlass(tokens[surfaceName]);
    for (const [bdName, bdHex] of Object.entries(BACKDROPS)) {
      badgeChecks++;
      const under = composite(surface.rgb, surface.alpha, hexToRgb(bdHex));
      const bg = composite(tint.rgb, tint.alpha, under);
      const ratio = contrastRatio(fg, bg);
      if (ratio < worst.ratio) worst = { ratio, rule: `${badge.text} (badge)`, surfaceName, bdName };
      if (ratio < BADGE_MIN) {
        failures++;
        console.log(`✘ badge ${badge.text.padEnd(12)} on ${surfaceName} over ${bdName.padEnd(26)} ${ratio.toFixed(2)} < ${BADGE_MIN}`);
      }
    }
  }
}

console.log(
  `\nWorst case: ${worst.rule} on ${worst.surfaceName} over ${worst.bdName} → ${worst.ratio.toFixed(2)}:1`,
);

if (failures) {
  console.log(`\n${failures} combination(s) below WCAG AA.`);
  process.exit(1);
}
console.log(`✔ All ${RULES.length * SURFACES.length * Object.keys(BACKDROPS).length + badgeChecks} combinations pass WCAG AA.`);
