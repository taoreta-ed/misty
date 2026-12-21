// `pnpm screenshots`: captura el laboratorio y guarda las imágenes en docs/images/.
//
// Uso:
//   pnpm build          # compila tokens + laboratorio en apps/lab/dist
//   pnpm screenshots    # sirve apps/lab/dist en un puerto local y toma las capturas
//
// LAB_URL=http://localhost:5173/ pnpm screenshots   # captura un laboratorio que ya está corriendo
//
// La primera vez en una máquina nueva: pnpm exec playwright install chromium
// Cada tema se captura sobre sus propios fondos: los cielos estrellados solo existen en oscuro.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'apps/lab/dist');
const OUT = join(ROOT, 'docs/images');
const SCENES = ['sky', 'meadow', 'grid', 'neutral'];
const THEMES = { light: SCENES, dark: [...SCENES, 'milkyway', 'pixel'] };
const SECTION_MARGIN = 24;
const VIEWPORT = { width: 1440, height: 900 };

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

/** Servidor estático mínimo para apps/lab/dist, así no hace falta otra terminal. */
async function serveDist() {
  try {
    await readFile(join(DIST, 'index.html'));
  } catch {
    throw new Error('No existe apps/lab/dist: ejecuta `pnpm build` primero.');
  }
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const server = process.env.LAB_URL ? null : await serveDist();
const baseUrl = process.env.LAB_URL ?? server.url;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 2 });
await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
await page.goto(baseUrl, { waitUntil: 'networkidle' });

// Espera a que se registren los componentes y carguen las fuentes, y apaga las
// transiciones para que ninguna captura quede a mitad de un cambio de fondo.
await page.evaluate(async () => {
  const tags = [...new Set([...document.querySelectorAll('*')].map((el) => el.localName))].filter((t) =>
    t.startsWith('misty-'),
  );
  await Promise.all(tags.map((t) => customElements.whenDefined(t)));
  await document.fonts.ready;
});
await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });

const written = [];
const shoot = async (target, name, options = {}) => {
  const path = join(OUT, name);
  await target.screenshot({ path, ...options });
  written.push(name);
};

for (const [theme, scenes] of Object.entries(THEMES)) {
  // Con el botón del laboratorio, para que el calibrador y los fondos también cambien de tema.
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== theme) await page.click('#theme-toggle');
  await page.waitForFunction((t) => document.documentElement.dataset.theme === t, theme);

  // Vista general del laboratorio sobre cada fondo
  for (const scene of scenes) {
    await page.click(`[data-scene-btn="${scene}"]`);
    await page.waitForFunction((s) => document.body.dataset.scene === s, scene);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);
    await shoot(page, `lab-${scene}-${theme}.png`);
  }

  // Una imagen por sección (color, superficies, botones, controles, badges, formulario),
  // con un margen alrededor para que el título no quede pegado al borde. El fondo es
  // `position: fixed`, así que cada sección se lleva a la ventana en vez de usar fullPage,
  // y se oculta la cabecera fija para que no tape la parte de arriba.
  await page.click('[data-scene-btn="sky"]');
  await page.waitForFunction(() => document.body.dataset.scene === 'sky');
  const hideHeader = await page.addStyleTag({ content: '.lab-header { visibility: hidden !important; }' });
  const sections = await page.locator('.showcase-section:not([data-lab-only])').all();
  for (const [i, section] of sections.entries()) {
    const title = slug(await section.locator('h2').first().innerText());
    const box = await section.evaluate((el, margin) => {
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - margin);
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }, SECTION_MARGIN);
    const clip = {
      x: Math.max(0, box.x - SECTION_MARGIN),
      y: Math.max(0, box.y - SECTION_MARGIN),
      width: box.width + SECTION_MARGIN * 2,
      height: Math.min(box.height + SECTION_MARGIN * 2, VIEWPORT.height - Math.max(0, box.y - SECTION_MARGIN)),
    };
    await shoot(page, `${String(i + 1).padStart(2, '0')}-${title}-${theme}.png`, { clip });
  }
  await hideHeader.evaluate((el) => el.remove());
}

await browser.close();
server?.close();
console.log(`${written.length} capturas guardadas en docs/images/:\n  ${written.join('\n  ')}`);
