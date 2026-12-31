import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, PARALLEL, mount, useLab } from './helpers.mjs';

const inner = (page, id) =>
  page.evaluate((name) => {
    const el = document.getElementById(name).shadowRoot.querySelector('[part="button"]');
    const { width, height } = el.getBoundingClientRect();
    const attributes = Object.fromEntries([...el.attributes].map((a) => [a.name, a.value]));
    return { tag: el.localName, width, height, attributes };
  }, id);
const state = (page) => page.evaluate(() => [window.clicks.join(), location.hash]);

for (const engine of Object.keys(ENGINES)) {
  describe(`componentes · ${engine}`, PARALLEL, () => {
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

    test('una subclase puede cambiar el estilo con el selector `button`', async () => {
      const page = await openLab();
      const style = await page.evaluate(async () => {
        const Base = customElements.get('misty-button');
        const sheet = new CSSStyleSheet();
        sheet.replaceSync('button { border-radius: 0; height: 60px; }');
        customElements.define('my-button', class extends Base { static styles = [Base.styles, sheet]; });
        const el = document.body.appendChild(document.createElement('my-button'));
        await el.updateComplete;
        const { borderRadius, height } = getComputedStyle(el.shadowRoot.querySelector('button'));
        return [borderRadius, height];
      });
      assert.deepEqual(style, ['0px', '60px']);
    });

    test('en claro, el punto del badge sigue al color base que cambie la página', async () => {
      const tones = ['accent', 'success', 'warning', 'danger', 'info'];
      const page = await mount(openLab, tones.map((v) => `<misty-badge dot tone="${v}">x</misty-badge>`).join(''));
      const dots = await page.evaluate((names) => {
        for (const name of names) document.documentElement.style.setProperty(`--misty-${name}-6`, 'rgb(1, 2, 3)');
        return [...document.querySelectorAll('[style*="z-index: 99"] misty-badge')].map(
          (el) => getComputedStyle(el.shadowRoot.querySelector('.dot')).backgroundColor,
        );
      }, tones);
      assert.deepEqual(dots, tones.map(() => 'rgb(1, 2, 3)'));
    });

    test('cambiar --misty-accent-1…10 cambia todo lo que lleva el acento, en ambos temas y en contenedores', async () => {
      const tokens = ['6', 'text', 'text-on-backdrop', 'icon', 'light-2'].map((name) => `--misty-accent-${name}`);
      const page = await mount(openLab, '<div data-theme="light"><i></i></div><div data-theme="dark"><i></i></div><i></i>');
      const colors = await page.evaluate((names) => {
        // La receta de docs/tokens.md.
        const steps = Array.from({ length: 10 }, (_, i) => `--misty-accent-${i + 1}: rgb(1, 2, 3);`);
        const style = document.createElement('style');
        style.textContent = `:root, [data-theme] { ${steps.join(' ')} }`;
        document.head.append(style);
        const read = () =>
          [...document.querySelectorAll('[style*="z-index: 99"] i')].flatMap((el) =>
            names.map((name) => {
              el.style.color = `var(${name})`;
              const [r, g, b] = getComputedStyle(el).color.match(/[\d.]+/g).map(Number);
              return (getComputedStyle(el).color.startsWith('color(') ? [r, g, b].map((v) => Math.round(v * 255)) : [r, g, b]).join();
            }),
          );
        return ['light', 'dark'].flatMap((theme) => {
          document.documentElement.dataset.theme = theme;
          return read();
        });
      }, [...tokens, '--misty-focus-ring']);
      assert.equal(colors.length, 36);
      assert.deepEqual([...new Set(colors)], ['1,2,3']);
    });

    test('los badges siempre van en mayúsculas', async () => {
      const page = await mount(openLab, '<misty-badge>Listo</misty-badge><misty-badge variant="plain">Listo</misty-badge>');
      const cases = await page.evaluate(() =>
        [...document.querySelectorAll('[style*="z-index: 99"] misty-badge')].map((el) => getComputedStyle(el).textTransform),
      );
      assert.deepEqual(cases, ['uppercase', 'uppercase']);
    });
  });
}
