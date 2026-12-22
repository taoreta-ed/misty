import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, useLab } from './helpers.mjs';

const KEY = 'misty-lab-theme';
const save = (theme) => ({ script: ([key, value]) => localStorage.setItem(key, value), arg: [KEY, theme] });
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);
const saved = (page) => page.evaluate((key) => localStorage.getItem(key), KEY);

for (const engine of Object.keys(ENGINES)) {
  describe(`tema · ${engine}`, { concurrency: true }, () => {
    const openLab = useLab(engine);

    test('sigue al sistema mientras no se elija uno', async () => {
      const page = await openLab();
      assert.equal(await theme(page), 'light');
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
      assert.equal(await saved(page), null);
      assert.deepEqual(page.errors, []);
    });

    test('la elección se guarda y gana al sistema', async () => {
      const page = await openLab({ colorScheme: 'dark' });
      await page.click('#theme-toggle');
      assert.deepEqual([await theme(page), await saved(page)], ['light', 'light']);
      await page.emulateMedia({ colorScheme: 'light' });
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.reload({ waitUntil: 'networkidle' });
      assert.equal(await theme(page), 'light');
    });

    test('se fija antes de pintar, sin parpadeo', async () => {
      const page = await openLab({
        init: {
          script: () => {
            localStorage.setItem('misty-lab-theme', 'dark');
            new MutationObserver((_, observer) => {
              if (!document.body) return;
              window.themeAtBody = document.documentElement.dataset.theme;
              observer.disconnect();
            }).observe(document, { childList: true, subtree: true });
          },
        },
      });
      assert.equal(await page.evaluate(() => window.themeAtBody), 'dark');
    });
  });
}

// Chromium puede oscurecer una página clara por su cuenta. El modo oscuro de Samsung Internet es otro: no se
// puede simular ni detectar (ver docs/tokens.md).
describe('tema · modo oscuro forzado', { concurrency: true }, () => {
  const openLab = useLab('chromium');
  const buttonHidden = (page) => page.evaluate(() => document.getElementById('theme-toggle').hidden);

  test('si el navegador no respeta la página, usa el tema oscuro y oculta el botón', async () => {
    const page = await openLab({ forcedDark: true });
    assert.deepEqual([await theme(page), await buttonHidden(page)], ['dark', true]);
  });

  test('también con «claro» guardado, sin borrar la elección', async () => {
    const page = await openLab({ forcedDark: true, init: save('light') });
    assert.deepEqual([await theme(page), await buttonHidden(page), await saved(page)], ['dark', true, 'light']);
  });

  test('el modo de alto contraste no cuenta como oscuro forzado', async () => {
    const page = await openLab({ forcedColors: 'active', colorScheme: 'dark', init: save('light') });
    assert.deepEqual([await theme(page), await buttonHidden(page)], ['light', false]);
  });

  test('un color de página propio y claro no cuenta como oscuro forzado', async () => {
    const page = await openLab({
      init: {
        script: () => {
          const real = window.getComputedStyle.bind(window);
          window.getComputedStyle = (el, pseudo) =>
            el.style?.backgroundColor === 'canvas' ? { backgroundColor: 'rgb(255, 251, 230)' } : real(el, pseudo);
        },
      },
    });
    assert.deepEqual([await theme(page), await buttonHidden(page)], ['light', false]);
  });

  test('si respeta `only light`, la elección «claro» se mantiene', async () => {
    const page = await openLab({ forcedDark: true, colorScheme: 'dark', init: save('light') });
    assert.deepEqual([await theme(page), await buttonHidden(page)], ['light', false]);
  });
});
