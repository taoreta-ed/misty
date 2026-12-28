/**
 * WCAG contrast check for Misty's translucent layers.
 *
 * Every text level is tested on every glass surface, composited over a set of
 * representative backdrops (the lab scenes, including their most saturated spot).
 * Each theme is tested against its own backdrops.
 * Run after `pnpm build` — reads dist/json/tokens.json and tokens.dark.json.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hexToRgb, composite, contrastRatio } from '../lib/palette.mjs';

const loadTokens = async (file) =>
  JSON.parse(await readFile(fileURLToPath(new URL(`../dist/json/${file}`, import.meta.url)), 'utf8'));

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

/**
 * `bare` lists text levels that also sit directly on the backdrop, without glass
 * (section titles, tags and links in the lab). Night scenes must stay dark enough for them, and day scenes light enough.
 * `icons` also checks the icon colors. Only the dark theme does: by day, green and orange dots stay near
 * 2:1 on purpose, because they always sit next to a text that says the same.
 * `wordmark` is the color of the large name in the lab's welcome screen, which glass layers cover. It
 * is tested as if it were solid, the worst case: the page draws the name slightly transparent.
 */
const THEMES = [
  {
    name: 'light',
    tokens: await loadTokens('tokens.json'),
    bare: ['Text1', 'Text2', 'AccentTextOnBackdrop'],
    wordmark: 'Accent9',
    backdrops: {
      white: '#FFFFFF',
      'neutral scene': '#E2E8F0',
      'sky scene (blue glow)': '#9FD3F2',
      'meadow scene (teal glow)': '#5ED3C1',
      'grid scene (blue disc)': '#82B6E4',
      'grid scene (amber disc)': '#DEA868',
      'milky way (dawn sky)': '#A6BEEE',
      '8-bit day (sky)': '#8FC4F2',
      '8-bit day (front mountains)': '#97A6DC',
    },
  },
  {
    name: 'dark',
    tokens: await loadTokens('tokens.dark.json'),
    bare: ['Text1', 'Text2', 'AccentTextOnBackdrop'],
    icons: true,
    wordmark: 'Accent2',
    backdrops: {
      black: '#000000',
      'neutral scene': '#111827',
      'sky scene (blue glow)': '#184668',
      'sky scene (indigo glow)': '#2B2F72',
      'meadow scene (teal glow)': '#0E5753',
      'meadow scene (amber glow)': '#543827',
      'grid scene (blue disc)': '#0E3F6E',
      'grid scene (amber disc)': '#53361A',
      'milky way (galactic core)': '#524862',
      '8-bit night (horizon)': '#5A2F6E',
      '8-bit night (lightest star)': '#474E84',
    },
  },
];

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

const BADGES = [
  { text: 'AccentText', tint: 'AccentLight2' },
  { text: 'SuccessText', tint: 'SuccessLight2' },
  { text: 'WarningText', tint: 'WarningLight2' },
  { text: 'DangerText', tint: 'DangerLight2' },
  { text: 'InfoText', tint: 'InfoLight2' },
  { text: 'Text2', tint: 'Fill2' },
];
const BADGE_SURFACES = ['Surface1', 'Surface2', 'Surface3'];
const BADGE_MIN = 4.5;

/** Icon colors, alone on the glass and on their own badge tint. WCAG asks 3:1 for graphics. */
const ICONS = ['Accent', 'Success', 'Warning', 'Danger', 'Info'];
const ICON_MIN = 3;

/** Outlines a control needs to be found (WCAG 1.4.11). The focus ring also shows up directly on the backdrop. */
const OUTLINES = ['FocusRing', 'BorderControl'];
const OUTLINE_MIN = 3;

/** e.g. "color-mix(in srgb, #5b5ce6 14%, transparent)" → { rgb, alpha } */
const parseTint = (name, value) => {
  const m = value.match(/^color-mix\(in srgb, (#[0-9a-f]{6}) ([\d.]+)%, transparent\)$/i);
  if (!m) throw new Error(`Cannot parse tint ${name}: ${value}`);
  return { rgb: hexToRgb(m[1]), alpha: Number(m[2]) / 100 };
};

let totalFailures = 0;

for (const { name: theme, tokens, backdrops, bare, icons, wordmark } of THEMES) {
  let checks = 0;
  let failures = 0;
  let worst = { ratio: Infinity };

  const check = (label, fg, bg, min, where) => {
    checks++;
    const ratio = contrastRatio(fg, bg);
    if (ratio < worst.ratio) worst = { ratio, label, where };
    if (ratio < min) {
      failures++;
      console.log(`✘ [${theme}] ${label.padEnd(20)} ${where.padEnd(44)} ${ratio.toFixed(2)} < ${min}`);
    }
  };

  const checkOutline = (name, bg, where) => {
    const { rgb, alpha } = parseTint(name, tokens[name]);
    check(name, composite(rgb, alpha, bg), bg, OUTLINE_MIN, where);
  };

  for (const [bdName, bdHex] of Object.entries(backdrops)) {
    const backdrop = hexToRgb(bdHex);

    for (const token of bare) check(token, hexToRgb(tokens[token]), backdrop, 4.5, `directly over ${bdName}`);
    checkOutline('FocusRing', backdrop, `directly over ${bdName}`);

    for (const surfaceName of SURFACES) {
      const surface = parseGlass(tokens[surfaceName]);
      const glass = composite(surface.rgb, surface.alpha, backdrop);
      const where = `on ${surfaceName} over ${bdName}`;

      for (const { token, min } of RULES) check(token, hexToRgb(tokens[token]), glass, min, where);
      for (const name of OUTLINES) checkOutline(name, glass, where);

      // Badges: status text sits on its own translucent tint (light-2) over the glass.
      if (!BADGE_SURFACES.includes(surfaceName)) continue;
      for (const { text, tint: tintName } of BADGES) {
        const tint = parseTint(tintName, tokens[tintName]);
        check(`${text} (badge)`, hexToRgb(tokens[text]), composite(tint.rgb, tint.alpha, glass), BADGE_MIN, where);
      }
      if (!icons) continue;
      for (const name of ICONS) {
        const icon = hexToRgb(tokens[`${name}Icon`]);
        const tint = parseTint(`${name}Light2`, tokens[`${name}Light2`]);
        check(`${name}Icon`, icon, glass, ICON_MIN, where);
        check(`${name}Icon (badge)`, icon, composite(tint.rgb, tint.alpha, glass), ICON_MIN, where);
      }
    }
  }

  // Glass over the lab's wordmark, a backdrop as strong as the text itself. The window keeps its
  // text on a nested surface-3 inside a surface-1 frame; its grip and the top bar use the popup density.
  const letters = hexToRgb(tokens[wordmark]);
  const layer = (name, backdrop, factor = 1) => {
    const { rgb, alpha } = parseGlass(tokens[name]);
    return composite(rgb, alpha * factor, backdrop);
  };
  const frame = layer('Surface1', letters);
  const wordmarkLayers = {
    'window content over the wordmark': layer('Surface3', frame, Number(tokens.GlassNested)),
    'window grip over the wordmark': layer('SurfacePopup', frame),
    'top bar over the wordmark': layer('SurfacePopup', letters),
  };
  for (const [where, glass] of Object.entries(wordmarkLayers)) {
    for (const token of ['Text1', 'Text2']) check(token, hexToRgb(tokens[token]), glass, 4.5, where);
  }

  console.log(`[${theme}] Worst case: ${worst.label} ${worst.where} → ${worst.ratio.toFixed(2)}:1`);
  if (!failures) console.log(`✔ [${theme}] All ${checks} combinations pass WCAG AA.`);
  totalFailures += failures;
}

if (totalFailures) {
  console.log(`\n${totalFailures} combination(s) below WCAG AA.`);
  process.exit(1);
}
