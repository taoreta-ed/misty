import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, useLab } from './helpers.mjs';

/** Opens the lab with only this markup on top. Clicks on elements with an id are kept in `window.clicks`. */
async function mount(openLab, markup) {
  const page = await openLab();
  await page.evaluate(async (html) => {
    const host = document.createElement('div');
    host.style.cssText = 'position: fixed; inset: 0; z-index: 99; padding: 20px; background: #fff';
    host.innerHTML = html;
    document.body.append(host);
    window.clicks = [];
    host.querySelectorAll('[id]').forEach((el) => el.addEventListener('click', () => window.clicks.push(el.id)));
    await Promise.all([...host.querySelectorAll('misty-button, misty-badge')].map((el) => el.updateComplete));
  }, markup);
  return page;
}

const inner = (page, id) =>
  page.evaluate((name) => {
    const el = document.getElementById(name).shadowRoot.querySelector('[part="button"]');
    const { width, height } = el.getBoundingClientRect();
    const attributes = Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]));
    return { tag: el.localName, width, height, attributes };
  }, id);
const state = (page) => page.evaluate(() => [window.clicks.join(), location.hash]);

for (const engine of Object.keys(ENGINES)) {
  describe(`componentes · ${engine}`, { concurrency: true }, () => {
    const openLab = useLab(engine);

    test('misty-button con `href` es un enlace del mismo tamaño', async () => {
      const page = await mount(
        openLab,
        '<misty-button id="a">Botón</misty-button> <misty-button id="b" href="#x" target="_self" rel="nofollow">Botón</misty-button>',
      );
      const [button, link] = [await inner(page, 'a'), await inner(page, 'b')];
      assert.deepEqual([button.tag, link.tag], ['button', 'a']);
      assert.ok(Math.abs(button.width - link.width) < 1 && button.height === link.height);
      const { href, target, rel } = link.attributes;
      assert.deepEqual([href, target, rel], ['#x', '_self', 'nofollow']);
      await page.evaluate(() => document.getElementById('b').focus());
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => location.hash === '#x');
      assert.deepEqual(await state(page), ['b', '#x']);
    });

    test('un enlace deshabilitado no navega ni avisa', async () => {
      const page = await mount(openLab, '<misty-button id="a" href="#x" disabled>Botón</misty-button>');
      const { attributes } = await inner(page, 'a');
      assert.deepEqual([attributes.href, attributes.role, attributes['aria-disabled']], [undefined, 'link', 'true']);
      await page.click('#a', { force: true });
      assert.deepEqual(await state(page), ['', '']);
    });

    test('en un formulario, el enlace no envía y el botón sí', async () => {
      const page = await mount(
        openLab,
        `<form><misty-button id="a" href="#x">Botón</misty-button>
          <misty-button id="b" type="submit" name="accion" value="guardar">Botón</misty-button></form>`,
      );
      await page.evaluate(() => {
        document.getElementById('a').closest('form').addEventListener('submit', (e) => {
          e.preventDefault();
          window.sent = new FormData(e.target).get('accion');
        });
      });
      await page.click('#a');
      assert.equal(await page.evaluate(() => window.sent), undefined);
      await page.click('#b');
      assert.equal(await page.evaluate(() => window.sent), 'guardar');
    });

    test('los badges siempre van en mayúsculas', async () => {
      const page = await mount(openLab, '<misty-badge>Listo</misty-badge><misty-badge appearance="plain">Listo</misty-badge>');
      const cases = await page.evaluate(() =>
        [...document.querySelectorAll('[style*="z-index: 99"] misty-badge')].map((el) => getComputedStyle(el).textTransform),
      );
      assert.deepEqual(cases, ['uppercase', 'uppercase']);
    });
  });
}
