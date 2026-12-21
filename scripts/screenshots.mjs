// `pnpm screenshots`: captura el laboratorio y guarda las imágenes en docs/images/.
//
// Uso:
//   pnpm build          # compila tokens + laboratorio en apps/lab/dist
//   pnpm screenshots    # sirve apps/lab/dist en un puerto local y toma las capturas
//
// LAB_URL=http://localhost:5173/ pnpm screenshots   # captura un laboratorio que ya está corriendo
//
// La primera vez en una máquina nueva: pnpm exec playwright install chromium
// Todos los fondos se capturan en ambos temas y siempre en español. También genera la imagen que se
// ve al compartir el enlace (apps/lab/public/og.png): haz otro `pnpm build` si quieres verla en dist.

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = join(ROOT, 'apps/lab/dist');
const OUT = join(ROOT, 'docs/images');
const OG_IMAGE = join(ROOT, 'apps/lab/public/og.png');
const SCENES = ['sky', 'meadow', 'grid', 'neutral', 'milkyway', 'pixel'];
const THEMES = ['light', 'dark'];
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

const server = process.env.LAB_URL ? null : await serveDist();
const baseUrl = process.env.LAB_URL ?? server.url;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();

/** Abre el laboratorio en español y listo para capturar. */
async function openLab({ theme, ...options }) {
  const page = await browser.newPage({ locale: 'es-ES', colorScheme: theme, reducedMotion: 'reduce', ...options });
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
  await page.addStyleTag({
    content: `*, *::before, *::after { transition: none !important; animation: none !important; }
      html { scroll-behavior: auto !important; }`,
  });
  return page;
}

/** Los fondos están en un menú cerrado, así que se elige sin abrirlo. */
async function setScene(page, scene) {
  await page.evaluate((s) => document.querySelector(`[data-scene-btn="${s}"]`).click(), scene);
  await page.waitForFunction((s) => document.body.dataset.scene === s, scene);
}

async function shootTheme(theme) {
  const written = [];
  const page = await openLab({ theme, viewport: VIEWPORT, deviceScaleFactor: 2 });
  const shoot = async (name, options = {}) => {
    await page.screenshot({ path: join(OUT, name), ...options });
    written.push(`docs/images/${name}`);
  };

  // La bienvenida sobre cada fondo
  for (const scene of SCENES) {
    await setScene(page, scene);
    await page.waitForTimeout(100);
    await shoot(`lab-${scene}-${theme}.png`);
  }

  // Una imagen por bloque con `data-shot` (su valor es el nombre del archivo), con un margen
  // alrededor para que el título no quede pegado al borde. El fondo es `position: fixed`, así que
  // cada bloque se lleva a la ventana en vez de usar fullPage. Se oculta lo que flota encima y la
  // columna de cada ficha deja de ser fija, para que quede alineada con su panel.
  await setScene(page, 'sky');
  await page.addStyleTag({
    content: `.site-nav, .calibrator-launcher { visibility: hidden !important; }
      .spec-info { position: static !important; }`,
  });
  for (const section of await page.locator('[data-shot]').all()) {
    const name = await section.getAttribute('data-shot');
    const box = await section.evaluate((el, margin) => {
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - margin);
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }, SECTION_MARGIN);
    const y = Math.max(0, box.y - SECTION_MARGIN);
    const clip = {
      x: Math.max(0, box.x - SECTION_MARGIN),
      y,
      width: box.width + SECTION_MARGIN * 2,
      height: Math.min(box.y + box.height + SECTION_MARGIN, VIEWPORT.height) - y,
    };
    await shoot(`${name}-${theme}.png`, { clip });
  }
  return written;
}

async function shootOgImage() {
  const page = await openLab({ theme: 'light', viewport: { width: 1200, height: 630 } });
  // Solo la identidad: sin barra ni línea de instalación, que en miniatura no se leen.
  await page.addStyleTag({
    content: `.site-nav, .hero-actions { display: none !important; }
      .hero-stage { --wordmark: 350px !important; min-height: 630px !important; padding: 32px 64px !important; }`,
  });
  await page.screenshot({ path: OG_IMAGE });
  return ['apps/lab/public/og.png'];
}

const written = (await Promise.all([...THEMES.map(shootTheme), shootOgImage()])).flat();

await browser.close();
server?.close();
console.log(`${written.length} capturas guardadas:\n  ${written.join('\n  ')}`);
