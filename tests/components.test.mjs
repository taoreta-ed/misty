import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { contrastRatio } from '../packages/tokens/lib/palette.mjs';
import { ENGINES, PARALLEL, eventually, mount, pixels, useLab } from './helpers.mjs';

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

    test('un botón no busca etiquetas externas: obliga a recorrer toda la página', async () => {
      const page = await mount(openLab, '<div id="host"></div>');
      const searches = await page.evaluate(async () => {
        const { get } = Object.getOwnPropertyDescriptor(ElementInternals.prototype, 'labels');
        let count = 0;
        Object.defineProperty(ElementInternals.prototype, 'labels', { configurable: true, get() { count++; return get.call(this); } });
        const searchesOf = async (tag) => {
          count = 0;
          const el = document.createElement(tag);
          el.textContent = 'Guardar';
          document.getElementById('host').append(el);
          await el.updateComplete;
          return count;
        };
        return { button: await searchesOf('misty-button'), input: await searchesOf('misty-input') };
      });
      assert.equal(searches.button, 0);
      assert.ok(searches.input > 0, 'el campo sí las necesita');
    });

    test('el estado ARIA llega al botón que se enfoca, y se quita', async () => {
      const page = await mount(
        openLab,
        `<misty-button id="a" aria-pressed="true">Negrita</misty-button>
          <misty-button id="b" href="#x" aria-current="page" aria-pressed="true">Inicio</misty-button>`,
      );
      const aria = async (id) => {
        const { attributes } = await inner(page, id);
        return Object.entries(attributes).filter(([name]) => name.startsWith('aria-')).map((pair) => pair.join('='));
      };
      assert.deepEqual(await aria('a'), ['aria-pressed=true']);
      assert.deepEqual(await aria('b'), ['aria-current=page'], 'un enlace no se queda pulsado');
      await page.evaluate(async () => {
        const button = document.getElementById('a');
        button.removeAttribute('aria-pressed');
        button.setAttribute('aria-haspopup', 'menu');
        button.ariaExpanded = false;
        await button.updateComplete;
      });
      assert.deepEqual(await aria('a'), ['aria-expanded=false', 'aria-haspopup=menu']);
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

describe('componentes · puntero', PARALLEL, () => {
  const openLab = useLab('chromium');
  const MARKUP = '<misty-button id="a">Guardar</misty-button>';
  /** Color of an element next to its left edge, away from the text. */
  const background = async (page, selector = '#a') => {
    const { x, y, height } = await page.locator(selector).boundingBox();
    return (await pixels(page, [[Math.round(x + 8), Math.round(y + height / 2)]]))[0];
  };

  for (const colorScheme of ['light', 'dark']) {
    test(`con el ratón encima, el texto de \`primary\` se sigue leyendo (${colorScheme})`, async () => {
      const page = await mount(openLab, MARKUP, { colorScheme });
      const rest = await background(page);
      await page.hover('#a');
      const hover = await background(page);
      assert.notEqual(hover, rest);
      const ratio = contrastRatio([255, 255, 255], hover.match(/\d+/g).map(Number));
      assert.ok(ratio >= 4.5, `${hover}: ${ratio.toFixed(2)}:1`);
    });
  }

  test('en una pantalla táctil, tocar algo no lo deja como si tuviera el ratón encima', async () => {
    const touch = { hasTouch: true, isMobile: true, colorScheme: 'dark' };
    const page = await mount(
      openLab,
      `${MARKUP}<misty-surface id="s" interactive>Tarjeta</misty-surface><misty-dialog id="d" heading="Título" close-label="Cerrar"></misty-dialog>`,
      touch,
    );
    const released = async (selector) => {
      const rest = await background(page, selector);
      await page.tap(selector);
      // It changes for a moment, while the browser shows the tap.
      await eventually(async () => assert.equal(await background(page, selector), rest, selector), 3000);
    };
    await released('#a');
    await released('#s');
    await page.evaluate(() => {
      const dialog = document.getElementById('d');
      dialog.addEventListener('cancel', (event) => event.preventDefault()); // stays open after the tap
      dialog.showModal();
    });
    await released('#d .close');
  });
});
