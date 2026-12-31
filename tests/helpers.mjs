import assert from 'node:assert/strict';
import { after, before } from 'node:test';
import { availableParallelism } from 'node:os';
import { chromium, webkit } from 'playwright';
import { serveDist } from '../scripts/serve-dist.mjs';

/** Chromium stands for Chrome and Edge; WebKit, for Safari. Neither reproduces Samsung Internet's dark mode. */
export const ENGINES = { chromium, webkit };

/**
 * Pages a `describe` opens at once. Node already runs several files in parallel, and without a GPU (as in CI)
 * every WebKit page paints the glass on the CPU: with too many, they all time out.
 */
export const PARALLEL = { concurrency: Math.max(2, Math.floor(availableParallelism() / 2)) };

export const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

/** Same color, give or take the rounding each engine does when painting. */
export function assertColor(actual, hex, message) {
  const [a, b] = [actual, rgb(hex)].map((color) => color.match(/\d+/g).map(Number));
  assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= 2), `${message}: ${actual}, se esperaba ${rgb(hex)}`);
}

/**
 * Repeats a check until it passes. After `timeout` ms, the last failure counts. It is long because in CI WebKit can
 * take several seconds to paint a frame, and some observers only run then. A check that passes does not wait for it.
 */
export async function eventually(check, timeout = 15000) {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      return await check();
    } catch (error) {
      if (Date.now() > end) throw error;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
}

/**
 * Starts the built lab and one browser for the tests of a `describe`. Returns `openLab()`, which opens it in a
 * clean session and collects the page errors in `page.errors`.
 */
export function useLab(engine) {
  let server;
  let browser;
  before(async () => {
    server = await serveDist();
    browser = await ENGINES[engine].launch();
  });
  after(async () => {
    await browser?.close();
    server?.close();
  });

  return async ({ path = '', forcedDark = false, init, ...options } = {}) => {
    const context = await browser.newContext({
      colorScheme: 'light',
      locale: 'es-ES',
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 700 },
      ...options,
    });
    const page = await context.newPage();
    page.errors = [];
    page.on('pageerror', (error) => page.errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && page.errors.push(message.text()));
    if (init) await page.addInitScript(init.script, init.arg);
    if (forcedDark) {
      const session = await context.newCDPSession(page);
      await session.send('Emulation.setAutoDarkModeOverride', { enabled: true });
    }
    await page.goto(server.url + path, { waitUntil: 'networkidle' });
    // On a slow machine the network can be idle before the lab's script has run.
    await page.waitForFunction(() => !document.querySelector(':not(:defined)'));
    return page;
  };
}

/** Opens the lab with only this markup on top. Clicks on elements with an id are kept in `window.clicks`. */
export async function mount(openLab, markup, options) {
  const page = await openLab(options);
  await page.evaluate(async (html) => {
    const host = document.createElement('div');
    host.style.cssText = 'position: fixed; inset: 0; z-index: 99; padding: 20px; background: #fff';
    host.innerHTML = html;
    document.body.append(host);
    window.clicks = [];
    host.querySelectorAll('[id]').forEach((el) => el.addEventListener('click', () => window.clicks.push(el.id)));
    await Promise.all([...host.querySelectorAll('*')].map((el) => el.updateComplete));
  }, markup);
  return page;
}

/** Leaves this much of the window in view, as the on-screen keyboard of a phone does. No desktop browser has one. */
export function keyboard(page, { height, offsetTop = 0, scale = 1 }) {
  return page.evaluate((view) => {
    for (const [name, value] of Object.entries(view)) {
      Object.defineProperty(window.visualViewport, name, { value, configurable: true });
    }
    window.visualViewport.dispatchEvent(new Event('resize'));
  }, { height, offsetTop, scale });
}

/** Color of some pixels of the window, as `rgb(r, g, b)`. */
export async function pixels(page, points) {
  const shot = (await page.screenshot({ scale: 'css' })).toString('base64');
  return page.evaluate(
    async ([data, list]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      Object.assign(canvas, { width: image.width, height: image.height });
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return list.map(([x, y]) => `rgb(${[...ctx.getImageData(x, y, 1, 1).data].slice(0, 3).join(', ')})`);
    },
    [shot, points],
  );
}
