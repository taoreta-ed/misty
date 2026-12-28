import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, PARALLEL, assertColor, eventually, pixels, rgb, useLab } from './helpers.mjs';

const themeColor = (page) =>
  page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((el) => el.content).join());
const pageColor = (page) => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const setScene = (page, scene) =>
  page.evaluate((name) => document.querySelector(`[data-scene-btn="${name}"]`).click(), scene);

for (const engine of Object.keys(ENGINES)) {
  describe(`fondo · ${engine}`, PARALLEL, () => {
    const openLab = useLab(engine);

    test('cubre la ventana sin crear scroll lateral', async () => {
      const page = await openLab();
      const [covers, overflows] = await page.evaluate(() => {
        const box = document.getElementById('backdrop').getBoundingClientRect();
        return [box.top <= 0 && box.bottom >= innerHeight, document.documentElement.scrollWidth > innerWidth];
      });
      assert.deepEqual([covers, overflows], [true, false]);
      assert.deepEqual(page.errors, []);
    });

    test('el color de la página sigue a la escena y al tema', async () => {
      const page = await openLab();
      assert.deepEqual([await pageColor(page), await themeColor(page)], [rgb('#D5D4F4'), '#BCC6EE']);
      await page.click('#theme-toggle');
      await page.waitForFunction(() => document.querySelector('meta[name="theme-color"]').content === '#262848');
      await setScene(page, 'pixel');
      await page.waitForFunction(() => document.querySelector('meta[name="theme-color"]').content === '#0A0A21');
      assert.equal(await pageColor(page), rgb('#140F30'));
    });

    test('al quitarlo restaura los colores de la página', async () => {
      const page = await openLab();
      await page.evaluate(() => document.getElementById('backdrop').remove());
      assert.equal(await themeColor(page), '');
      assert.equal(await page.evaluate(() => document.adoptedStyleSheets.length), 0);
    });

    test('una actualización pendiente al quitarlo no vuelve a teñir la página', async () => {
      const page = await openLab();
      const left = await page.evaluate(async () => {
        const colors = () => document.adoptedStyleSheets.length + document.querySelectorAll('meta[name="theme-color"]').length;
        const lab = document.getElementById('backdrop');
        lab.remove();
        lab.scene = 'pixel';
        await lab.updateComplete;
        const changed = colors();
        const brief = document.body.appendChild(document.createElement('misty-backdrop'));
        brief.remove();
        await brief.updateComplete;
        return [changed, colors()];
      });
      assert.deepEqual(left, [0, 0]);
    });

    test('oculto no tiñe la página, y al mostrarlo vuelve a hacerlo', async () => {
      const page = await openLab();
      const waitForColor = (color) =>
        page.waitForFunction(
          (expected) => (document.querySelector('meta[name="theme-color"]')?.content ?? '') === expected,
          color,
          { timeout: 3000 },
        );
      await page.evaluate(() => (document.getElementById('backdrop').hidden = true));
      await waitForColor('');
      await page.evaluate(() => (document.getElementById('backdrop').hidden = false));
      await waitForColor('#BCC6EE');
    });

    test('con dos fondos, quitar uno deja los colores del otro', async () => {
      const page = await openLab();
      await page.evaluate(async () => {
        const second = Object.assign(document.createElement('misty-backdrop'), { scene: 'grid' });
        document.body.append(second);
        await second.updateComplete;
      });
      assert.equal(await themeColor(page), '#DAE0E8');
      await page.evaluate(() => document.querySelector('body > misty-backdrop[scene="grid"]').remove());
      assert.deepEqual([await pageColor(page), await themeColor(page)], [rgb('#D5D4F4'), '#BCC6EE']);
    });

    test('cambia de escena con un fundido, salvo con movimiento reducido', async () => {
      const duration = (page) =>
        page.evaluate(() => getComputedStyle(document.querySelector('#backdrop').shadowRoot.querySelector('.scene')).transitionDuration);
      assert.equal(await duration(await openLab({ reducedMotion: 'no-preference' })), '0.32s');
      assert.equal(await duration(await openLab()), '0s');
    });

    test('`contained` llena su contenedor, sigue su tema y no toca la página', async () => {
      const page = await openLab({ colorScheme: 'dark' });
      const before = await themeColor(page);
      const result = await page.evaluate(async () => {
        const box = document.createElement('div');
        box.dataset.theme = 'light';
        box.style.cssText = 'position: relative; width: 200px; height: 100px';
        box.innerHTML = '<misty-backdrop contained scene="no-existe"></misty-backdrop>';
        document.body.append(box);
        const backdrop = box.firstElementChild;
        await backdrop.updateComplete;
        const { width, height } = backdrop.getBoundingClientRect();
        return [width, height, backdrop.shadowRoot.querySelector('.scene').className];
      });
      assert.deepEqual(result, [200, 100, 'scene milkyway light']);
      assert.equal(await themeColor(page), before);
    });

    // Safari en iOS recorta el fondo detrás de sus barras y ahí deja ver el color de <html>. Sin el fondo
    // se ve ese color en toda la ventana: arriba debe ser el del cielo y abajo el de las montañas.
    test('en iOS cada barra toma el color de su borde, en cualquier punto de la página', async () => {
      const page = await openLab({
        init: {
          script: () => {
            const supports = CSS.supports.bind(CSS);
            CSS.supports = (...args) => args[0] === '-webkit-touch-callout' || supports(...args);
          },
        },
      });
      await setScene(page, 'pixel');
      await page.addStyleTag({
        content: 'html { scroll-behavior: auto !important; } #backdrop, .site-nav, .page { visibility: hidden !important; }',
      });
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (const y of [0, 100, 600, Math.round(height / 2), height - 1500, height]) {
        await page.evaluate((top) => scrollTo(0, top), y);
        await eventually(async () => {
          const [top, bottom] = await pixels(page, [[5, 2], [5, 697]]);
          assertColor(top, '#8FC4F2', `arriba, scroll ${y}`);
          assertColor(bottom, '#97A6DC', `abajo, scroll ${y}`);
        });
      }
      // Más allá del final de la página solo se ve el color liso.
      assert.equal(await pageColor(page), rgb('#97A6DC'));
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForFunction((color) => getComputedStyle(document.documentElement).backgroundColor === color, rgb('#8FC4F2'));
    });
  });
}
