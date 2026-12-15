/**
 * Generates src/primitive/palette.json (W3C DTCG) from a handful of base colors.
 * Edit BASES to change a hue; the 10-step ramp is derived automatically.
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { generatePalette } from '../lib/palette.mjs';

export const BASES = {
  iris: { base: '#5B5CE6', description: 'Default Misty accent' },
  gray: { base: '#64748B', description: 'Slate-tinted neutral ramp (text, fills, borders)' },
  blue: { base: '#0E78D5', description: 'Aero blue — info status' },
  green: { base: '#0F9D58', description: 'Success status' },
  orange: { base: '#D97706', description: 'Warning status' },
  red: { base: '#DC2626', description: 'Danger status' },
};

const color = {
  white: { $value: '#FFFFFF', $type: 'color' },
  black: { $value: '#000000', $type: 'color' },
};

for (const [name, { base, description }] of Object.entries(BASES)) {
  const ramp = { $description: `${description}. Generated from ${base} (step 6) — do not edit by hand.` };
  generatePalette(base).forEach((hex, i) => {
    ramp[String(i + 1)] = { $value: hex, $type: 'color' };
  });
  color[name] = ramp;
}

const out = fileURLToPath(new URL('../src/primitive/palette.json', import.meta.url));
await writeFile(out, `${JSON.stringify({ color }, null, 2)}\n`);
console.log(`✔ palette.json written (${Object.keys(BASES).join(', ')})`);
