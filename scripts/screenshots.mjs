// Borrador de `pnpm screenshots` (Fase 2 del roadmap), sin probar todavía.
// Toma capturas del laboratorio y las guarda en docs/images/.
//
// Uso:
//   pnpm build && pnpm --filter @misty-ds/lab preview   # sirve el lab en http://localhost:4173
//   node scripts/screenshots.mjs                         # en otra terminal
//
// Requiere Playwright como devDependency de la raíz:
//   pnpm add -D -w playwright && pnpm exec playwright install chromium
//
// Cuando exista el modo oscuro, cambia THEMES a ['light', 'dark'].

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE_URL = process.env.LAB_URL ?? 'http://localhost:4173/';
const OUT = new URL('../docs/images/', import.meta.url);
const SCENES = ['sky', 'meadow', 'grid', 'neutral'];
const THEMES = ['light'];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

for (const theme of THEMES) {
  await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);

  // Vista general del laboratorio sobre cada fondo
  for (const scene of SCENES) {
    await page.click(`[data-scene-btn="${scene}"]`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: new URL(`lab-${scene}-${theme}.png`, OUT).pathname });
  }

  // Una imagen por sección (color, superficies, botones, controles, badges, formulario)
  await page.click('[data-scene-btn="sky"]');
  const sections = await page.locator('.showcase-section').all();
  for (const [i, section] of sections.entries()) {
    const title = (await section.locator('h2').first().innerText())
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    await section.screenshot({ path: new URL(`${String(i + 1).padStart(2, '0')}-${title}-${theme}.png`, OUT).pathname });
  }
}

await browser.close();
console.log('Capturas guardadas en docs/images/');
