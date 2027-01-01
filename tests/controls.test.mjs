/** Los controles de formulario se comportan como los nativos: envío, clic, reinicio, nombre accesible y foco. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, PARALLEL, eventually, mount, useLab } from './helpers.mjs';

/** Keeps every submit of `#f` in `window.sent`, as the page sees it. */
const recordSubmits = (page) =>
  page.evaluate(() => {
    window.sent = [];
    const form = document.getElementById('f');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      window.sent.push({
        submitter: e.submitter && [e.submitter.name, e.submitter.value],
        data: [...new FormData(form)],
        withSubmitter: [...new FormData(form, e.submitter)],
      });
    });
  });
const sent = (page) => page.evaluate(() => window.sent);
const count = async (page) => (await sent(page)).length;
const pressEnterIn = async (page, id) => {
  await page.locator(`#${id}`).click();
  await page.keyboard.press('Enter');
};
const prop = (page, id, name) => page.evaluate(([i, n]) => document.getElementById(i)[n], [id, name]);
const formData = (page) => page.evaluate(() => [...new FormData(document.getElementById('f'))]);

for (const engine of Object.keys(ENGINES)) {
  describe(`controles · ${engine}`, PARALLEL, () => {
    const openLab = useLab(engine);

    test('Enter en un campo pulsa el botón de envío una sola vez', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-input id="i" name="i" value="x"></misty-input><misty-input></misty-input>
          <misty-button href="#no" type="submit">Enlace</misty-button><misty-button>Otro</misty-button>
          <misty-button id="b" type="submit" name="accion" value="guardar">Enviar</misty-button></form>`,
      );
      await recordSubmits(page);
      await pressEnterIn(page, 'i');
      const [first, ...rest] = await sent(page);
      assert.deepEqual(rest, []);
      assert.deepEqual(first.submitter, ['accion', 'guardar']);
      assert.deepEqual((await page.evaluate(() => window.clicks)).filter((id) => id === 'b'), ['b']);
      assert.equal(await page.evaluate(() => location.hash), '');
    });

    test('Enter también funciona con un botón nativo', async () => {
      const page = await mount(
        openLab,
        '<form id="f"><misty-input id="i"></misty-input><button name="n" value="1">Enviar</button></form>',
      );
      await recordSubmits(page);
      await pressEnterIn(page, 'i');
      assert.deepEqual((await sent(page)).map((s) => s.submitter), [['n', '1']]);
    });

    test('Enter no envía si el botón está deshabilitado o la página lo cancela', async () => {
      const page = await mount(
        openLab,
        '<form id="f"><misty-input id="i"></misty-input><misty-button id="b" type="submit" disabled>Enviar</misty-button></form>',
      );
      await recordSubmits(page);
      await pressEnterIn(page, 'i');
      assert.equal(await count(page), 0);
      await page.evaluate(async () => {
        const b = document.getElementById('b');
        b.disabled = false;
        await b.updateComplete;
        document.getElementById('i').addEventListener('keydown', (e) => e.preventDefault(), { once: true });
      });
      await pressEnterIn(page, 'i');
      assert.equal(await count(page), 0);
      await pressEnterIn(page, 'i');
      assert.equal(await count(page), 1);
    });

    test('sin botón, Enter solo envía si hay un único campo de texto', async () => {
      const page = await mount(openLab, '<form id="f"><misty-input id="i"></misty-input><misty-toggle></misty-toggle></form>');
      await recordSubmits(page);
      await pressEnterIn(page, 'i');
      assert.equal(await count(page), 1);
      await page.evaluate(() => document.getElementById('f').append(document.createElement('misty-input')));
      await pressEnterIn(page, 'i');
      assert.equal(await count(page), 1);
    });

    test('el botón que envía llega en `event.submitter` y su valor no se duplica', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-input name="i" value="x"></misty-input>
          <misty-button id="b" type="submit" name="accion" value="guardar">Enviar</misty-button></form>`,
      );
      await recordSubmits(page);
      const expected = [['i', 'x'], ['accion', 'guardar']];
      await page.click('#b');
      assert.deepEqual(await sent(page), [{ submitter: ['accion', 'guardar'], data: expected, withSubmitter: expected }]);
      // Nothing is left behind: the button only counts while it submits.
      assert.deepEqual(await formData(page), [['i', 'x']]);
      assert.equal(await page.evaluate(() => document.querySelectorAll('#f > button').length), 0);
    });

    test('un formulario inválido no se envía ni deja restos', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-input id="i" name="i" required></misty-input>
          <misty-button id="b" type="submit" name="accion" value="guardar">Enviar</misty-button></form>`,
      );
      await recordSubmits(page);
      await page.click('#b');
      assert.equal(await count(page), 0);
      assert.equal(await page.evaluate(() => document.querySelectorAll('#f > button').length), 0);
      assert.deepEqual(await formData(page), [['i', '']]);
    });

    test('click() actúa como en un control nativo', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-toggle id="t"></misty-toggle><misty-checkbox id="c" indeterminate></misty-checkbox>
          <misty-checkbox id="d" disabled></misty-checkbox><misty-button id="b" type="submit">Enviar</misty-button>
          <misty-button id="a" href="#x">Enlace</misty-button></form>`,
      );
      await recordSubmits(page);
      await page.evaluate(() => {
        window.changes = [];
        document.getElementById('f').addEventListener('change', (e) => window.changes.push([e.target.id, e.target.checked]));
        for (const id of ['t', 'c', 'd', 'b', 'a']) document.getElementById(id).click();
      });
      await page.waitForFunction(() => location.hash === '#x');
      assert.deepEqual(await page.evaluate(() => window.changes), [['t', true], ['c', true]]);
      assert.equal(await prop(page, 'c', 'indeterminate'), false);
      assert.equal(await count(page), 1);
      const clicks = await page.evaluate(() => window.clicks);
      assert.deepEqual(clicks.filter((id) => 'ab'.includes(id)), ['b', 'a']);
    });

    test('un <label> externo cambia el control una sola vez', async () => {
      const page = await mount(
        openLab,
        `<label for="t" id="l">Fuera</label><misty-toggle id="t"></misty-toggle>
          <label><span id="m">Dentro</span><misty-checkbox id="c"></misty-checkbox></label>`,
      );
      await page.click('#l');
      assert.equal(await prop(page, 't', 'checked'), true);
      await page.click('#t');
      assert.equal(await prop(page, 't', 'checked'), false);
      await page.click('#m');
      assert.equal(await prop(page, 'c', 'checked'), true);
      await page.click('#c');
      assert.equal(await prop(page, 'c', 'checked'), false);
    });

    test('teclado: Espacio en ambos y Enter solo en el toggle', async () => {
      const page = await mount(openLab, '<misty-toggle id="t"></misty-toggle><misty-checkbox id="c"></misty-checkbox>');
      const press = async (id, key) => {
        await page.evaluate((i) => document.getElementById(i).focus(), id);
        await page.keyboard.press(key);
        return prop(page, id, 'checked');
      };
      assert.deepEqual([await press('t', 'Space'), await press('t', 'Enter')], [true, false]);
      assert.deepEqual([await press('c', 'Space'), await press('c', 'Enter')], [true, true]);
    });

    test('reset vuelve al estado inicial aunque el control se haya movido', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-checkbox id="c" name="c"></misty-checkbox><misty-toggle id="t" name="t" checked></misty-toggle>
          <misty-input id="i" name="i" value="inicial"></misty-input></form>`,
      );
      const initial = [['t', 'on'], ['i', 'inicial']];
      assert.deepEqual(await formData(page), initial);
      await page.click('#c');
      await page.click('#t');
      await page.locator('#i').pressSequentially('!');
      const moved = await page.evaluate(async () => {
        const form = document.getElementById('f');
        const controls = [...form.children];
        await Promise.all(controls.map((el) => el.updateComplete));
        for (const el of controls) form.append(el);
        await Promise.all(controls.map((el) => el.updateComplete));
        const before = Object.fromEntries(new FormData(form));
        form.reset();
        await Promise.all(controls.map((el) => el.updateComplete));
        return { before, after: [...new FormData(form)] };
      });
      assert.equal(moved.before.c, 'on');
      assert.equal(moved.before.t, undefined);
      assert.deepEqual(moved.after, initial);
    });

    test('`aria-label` da nombre al control que se enfoca', async () => {
      const page = await mount(
        openLab,
        `<misty-input id="i" aria-label="Buscar"></misty-input><misty-toggle id="t" aria-label="Sonido"></misty-toggle>
          <misty-checkbox id="c" aria-label="Elegir"></misty-checkbox><misty-button id="b" aria-label="Cerrar">×</misty-button>
          <misty-button id="a" href="#x" aria-label="Inicio">⌂</misty-button>`,
      );
      const named = (id, role, name) => page.locator(`#${id}`).getByRole(role, { name, exact: true }).count();
      assert.deepEqual(
        await Promise.all([
          named('i', 'textbox', 'Buscar'),
          named('t', 'switch', 'Sonido'),
          named('c', 'checkbox', 'Elegir'),
          named('b', 'button', 'Cerrar'),
          named('a', 'link', 'Inicio'),
        ]),
        [1, 1, 1, 1, 1],
      );
      await page.evaluate(() => (document.getElementById('i').ariaLabel = 'Filtrar'));
      assert.equal(await named('i', 'textbox', 'Filtrar'), 1);
    });

    test('un <label> externo da nombre al control que se enfoca', async () => {
      const page = await mount(
        openLab,
        `<label for="i" id="l">Correo</label><misty-input id="i" helper="Ayuda"></misty-input>
          <label>Sonido <misty-toggle id="t"></misty-toggle></label>
          <misty-checkbox id="c"></misty-checkbox><label for="c">Elegir</label><label for="c">fila</label>
          <label for="own">Fuera</label><misty-input id="own" label="Dentro"></misty-input>
          <label for="aria">Fuera</label><misty-input id="aria" aria-label="Propio"></misty-input>
          <label for="slot">Fuera</label><misty-checkbox id="slot">Contenido</misty-checkbox>`,
      );
      /** Playwright works out the names itself; this is what the browser tells a screen reader. */
      const announced = async () => {
        const session = await page.context().newCDPSession(page);
        const { nodes } = await session.send('Accessibility.getFullAXTree');
        const own = nodes.filter((n) => ['textbox', 'switch', 'checkbox'].includes(n.role?.value) && !n.ignored);
        return own.map((n) => n.name?.value.trim());
      };
      const expectNames = async (...names) => {
        const all = await announced();
        for (const name of names) assert.ok(all.includes(name), `${name}: ${all.join(' | ')}`);
      };
      if (engine === 'chromium') await expectNames('Correo', 'Sonido', 'Elegir fila', 'Dentro', 'Propio', 'Contenido');
      const named = (id, role, name) => page.locator(`#${id}`).getByRole(role, { name, exact: true }).count();
      assert.deepEqual(
        await Promise.all([
          named('i', 'textbox', 'Correo'),
          named('t', 'switch', 'Sonido'),
          named('c', 'checkbox', 'Elegir fila'),
          named('own', 'textbox', 'Dentro'),
          named('aria', 'textbox', 'Propio'),
          named('slot', 'checkbox', 'Contenido'),
        ]),
        [1, 1, 1, 1, 1, 1],
      );
      const linked = (id) =>
        page.evaluate((i) => {
          const control = document.getElementById(i).shadowRoot.querySelector('input, .control');
          return (control.ariaLabelledByElements ?? []).map((el) => el.textContent.trim());
        }, id);
      assert.deepEqual(await Promise.all(['i', 'c', 'own', 'aria', 'slot'].map(linked)), [['Correo'], ['Elegir', 'fila'], [], [], []]);

      // The name follows the text, and a label added later counts when the control gets the focus.
      await page.evaluate(() => {
        document.getElementById('l').textContent = 'Email';
        document.getElementById('t').parentElement.replaceWith(document.getElementById('t'));
        document.getElementById('t').insertAdjacentHTML('beforebegin', '<label for="t">Volumen</label>');
      });
      assert.deepEqual(await linked('i'), ['Email']);
      for (const id of ['i', 't']) await page.evaluate((i) => document.getElementById(i).focus(), id);
      await eventually(async () => assert.deepEqual([await named('i', 'textbox', 'Email'), await named('t', 'switch', 'Volumen')], [1, 1]));
      if (engine === 'chromium') await expectNames('Email', 'Volumen');
    });

    test('dentro de un <fieldset disabled> se ve igual que con `disabled`', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><fieldset id="s" disabled><misty-input id="i" name="i" value="x"></misty-input></fieldset></form>
          <misty-input id="d" disabled></misty-input><misty-input id="n"></misty-input>`,
      );
      const background = (id) =>
        page.evaluate((i) => getComputedStyle(document.getElementById(i).shadowRoot.querySelector('.wrap')).backgroundColor, id);
      assert.equal(await background('i'), await background('d'));
      assert.deepEqual(await formData(page), []);
      await page.evaluate(() => (document.getElementById('s').disabled = false));
      assert.equal(await background('i'), await background('n'));
    });

    test('se puede volver a habilitar, también dentro de un <fieldset>', async () => {
      const ids = ['i', 't', 'c', 'b', 'a'];
      const page = await mount(
        openLab,
        `<form><fieldset id="s"><misty-input id="i" disabled></misty-input><misty-toggle id="t" disabled></misty-toggle>
          <misty-checkbox id="c" disabled></misty-checkbox><misty-button id="b" disabled>B</misty-button>
          <misty-button id="a" href="#x" disabled>A</misty-button></fieldset></form>`,
      );
      /** Changes `disabled` on the controls and on the fieldset, and tells which controls ended up disabled. */
      const set = (own, fieldset) =>
        page.evaluate(
          async ([list, value, parent]) => {
            const controls = list.map((id) => document.getElementById(id));
            document.getElementById('s').disabled = parent;
            for (const el of controls) el.disabled = value;
            await Promise.all(controls.map((el) => el.updateComplete));
            return controls
              .filter((el) => el.shadowRoot.querySelector(':disabled, [aria-disabled="true"]'))
              .map((el) => el.id);
          },
          [ids, own, fieldset],
        );
      assert.deepEqual(await set(false, false), []);
      assert.deepEqual(await set(true, true), ids);
      assert.deepEqual(await set(false, true), ids);
      assert.deepEqual(await set(false, false), []);
    });

    test('el texto del campo mide 14 px en escritorio y al menos 16 px en iOS, con la misma altura', async () => {
      const page = await mount(
        openLab,
        '<misty-input id="i"></misty-input><misty-input id="g" style="--misty-font-size-md: 20px"></misty-input>',
      );
      const measure = () =>
        page.evaluate(() =>
          ['i', 'g'].map((id) => {
            const input = document.getElementById(id).shadowRoot.querySelector('input');
            return [getComputedStyle(input).fontSize, input.getBoundingClientRect().height];
          }),
        );
      assert.deepEqual(await measure(), [['14px', 36], ['20px', 36]]);
      // No desktop engine matches the iOS condition, so its rules are applied by hand. The zoom itself needs a phone.
      const conditions = await page.evaluate(() => {
        const rules = customElements
          .get('misty-input')
          .elementStyles.flatMap(({ styleSheet }) => [...styleSheet.cssRules])
          .filter((rule) => rule instanceof CSSSupportsRule);
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(rules.flatMap((rule) => [...rule.cssRules].map((r) => r.cssText)).join(''));
        for (const id of ['i', 'g']) document.getElementById(id).shadowRoot.adoptedStyleSheets.push(sheet);
        return rules.map((rule) => rule.conditionText);
      });
      assert.deepEqual(conditions, ['(-webkit-touch-callout: none)']);
      assert.deepEqual(await measure(), [['16px', 36], ['20px', 36]]);
    });

    test('los límites del campo validan como en un <input> nativo', async () => {
      const attributes = {
        min3: 'minlength="3"',
        max3: 'maxlength="3"',
        pattern: 'pattern="[a-z]+"',
        low: 'type="number" min="5"',
        high: 'type="number" max="5"',
        step: 'type="number" step="5"',
        number: 'type="number"',
      };
      const markup = Object.entries(attributes)
        .map(([id, list]) => `<misty-input id="${id}" ${list}></misty-input><input id="n-${id}" ${list}>`)
        .join('');
      const page = await mount(openLab, `<form id="f">${markup}</form>`);
      const flags = (id) =>
        page.evaluate((i) => {
          const { validity } = document.getElementById(i);
          return Object.keys(ValidityState.prototype).filter((key) => validity[key]);
        }, id);
      const typed = { min3: 'ab', max3: 'abcdef', pattern: 'A1', low: '3', high: '7', step: '7', number: '1e' };
      const expected = {
        min3: ['tooShort'], max3: ['valid'], pattern: ['patternMismatch'], low: ['rangeUnderflow'],
        high: ['rangeOverflow'], step: ['stepMismatch'], number: ['badInput'],
      };
      for (const [id, text] of Object.entries(typed)) {
        for (const target of [id, `n-${id}`]) await page.locator(`#${target}`).pressSequentially(text);
        assert.deepEqual([await flags(id), await flags(`n-${id}`)], [expected[id], expected[id]], id);
        assert.equal(await prop(page, id, 'validationMessage'), await prop(page, `n-${id}`, 'validationMessage'), id);
      }
      assert.equal(await prop(page, 'max3', 'value'), 'abc');
      // As in a native field, the length only counts once the user edits.
      await page.evaluate(() => Object.assign(document.getElementById('max3'), { value: 'abcdef' }).updateComplete);
      assert.deepEqual(await flags('max3'), ['valid']);
    });

    test('los datos y la validez ya están al día en el evento `input`', async () => {
      const page = await mount(openLab, '<form id="f"><misty-input id="i" name="i" required></misty-input></form>');
      await page.evaluate(() => {
        window.seen = [];
        document.getElementById('i').addEventListener('input', (e) => {
          window.seen.push([new FormData(document.getElementById('f')).get('i'), e.target.validity.valid]);
        });
      });
      await page.locator('#i').pressSequentially('ab');
      assert.deepEqual(await page.evaluate(() => window.seen), [['a', true], ['ab', true]]);
    });

    test('un campo `readonly` se enfoca y se envía, pero ni se edita ni se valida', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-input id="i" name="i" value="fijo" pattern="[0-9]+" readonly></misty-input>
          <misty-input id="r" name="r" required readonly></misty-input>
          <misty-button id="b" type="submit">Enviar</misty-button></form>
          <misty-input id="d" value="fijo" disabled></misty-input>`,
      );
      await recordSubmits(page);
      await page.locator('#i').click();
      await page.keyboard.type('x');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'i');
      assert.equal(await prop(page, 'i', 'value'), 'fijo');
      await page.click('#b');
      assert.deepEqual((await sent(page)).map(({ data }) => data), [[['i', 'fijo'], ['r', '']]]);
      const color = (id) =>
        page.evaluate((i) => getComputedStyle(document.getElementById(i).shadowRoot.querySelector('input')).color, id);
      assert.notEqual(await color('i'), await color('d'));
      await page.evaluate(() => Object.assign(document.getElementById('i'), { readOnly: false }).updateComplete);
      assert.equal(await page.evaluate(() => document.getElementById('f').checkValidity()), false);
    });

    test('`inputmode` llega al elemento que abre el teclado', async () => {
      const page = await mount(openLab, '<misty-input id="i" inputmode="numeric"></misty-input><misty-input id="n"></misty-input>');
      const inner = (id) =>
        page.evaluate((i) => document.getElementById(i).shadowRoot.querySelector('input').getAttribute('inputmode'), id);
      assert.deepEqual([await inner('i'), await inner('n')], ['numeric', null]);
    });

    test('`required` y `error` bloquean el envío hasta resolverse', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-checkbox id="c" required missing-message="Acéptalo"></misty-checkbox>
          <misty-input id="i" required></misty-input><misty-button id="b" type="submit">Enviar</misty-button></form>`,
      );
      await recordSubmits(page);
      assert.equal(await prop(page, 'c', 'validationMessage'), 'Acéptalo');
      assert.equal(await page.evaluate(() => document.getElementById('i').validity.valueMissing), true);
      await page.click('#c');
      await page.locator('#i').pressSequentially('x');
      await page.evaluate(() => (document.getElementById('i').error = 'Ya existe'));
      await page.click('#b');
      assert.equal(await prop(page, 'i', 'validationMessage'), 'Ya existe');
      assert.equal(await count(page), 0);
      await page.evaluate(() => (document.getElementById('i').error = null));
      await page.click('#b');
      assert.equal(await count(page), 1);
    });

    test('un `error` vacío es no tener error, también en el aspecto', async () => {
      const page = await mount(
        openLab,
        `<misty-input id="i" error=""></misty-input><misty-select id="s" error=""><option>A</option></misty-select>`,
      );
      const look = (id) =>
        page.evaluate(async (name) => {
          const el = document.getElementById(name);
          await el.updateComplete;
          return [el.hasAttribute('error'), el.validity.valid, getComputedStyle(el.shadowRoot.querySelector('.wrap')).borderTopColor];
        }, id);
      for (const id of ['i', 's']) {
        const clean = await look(id);
        assert.deepEqual(clean.slice(0, 2), [false, true], id);
        await page.evaluate((name) => (document.getElementById(name).error = 'Revísalo'), id);
        const wrong = await look(id);
        assert.deepEqual(wrong.slice(0, 2), [true, false], id);
        assert.notEqual(wrong[2], clean[2], id);
        await page.evaluate((name) => (document.getElementById(name).error = ''), id);
        assert.deepEqual(await look(id), clean, id);
      }
    });

    test('la casilla es cuadrada, para no confundirla con un botón de opción', async () => {
      const page = await mount(openLab, '<misty-checkbox id="c"></misty-checkbox>');
      const [radius, width] = await page.evaluate(() => {
        const style = getComputedStyle(document.getElementById('c').shadowRoot.querySelector('.box'));
        return [parseFloat(style.borderTopLeftRadius), parseFloat(style.width)];
      });
      assert.ok(radius > 0 && radius < width / 3, `radio de ${radius} en una caja de ${width}`);
    });
  });
}

describe('controles · alto contraste', PARALLEL, () => {
  const openLab = useLab('chromium');
  const MARKUP = `<misty-input id="i"></misty-input><misty-button id="b">B</misty-button>
    <misty-button id="a" href="#x" variant="ghost">A</misty-button><misty-surface id="s" interactive tabindex="0">S</misty-surface>
    <misty-toggle id="t"></misty-toggle><misty-toggle id="t1" checked></misty-toggle>
    <misty-checkbox id="c"></misty-checkbox><misty-checkbox id="c1" checked></misty-checkbox>`;

  for (const forcedColors of ['active', 'none']) {
    test(`todos los controles muestran el foco (colores forzados: ${forcedColors})`, async () => {
      const page = await mount(openLab, MARKUP, { forcedColors });
      for (const id of ['i', 'b', 'a', 's', 't', 'c']) {
        await page.evaluate((name) => document.getElementById(name).focus(), id);
        await page.keyboard.press('Shift'); // the last input is the keyboard, so `:focus-visible` applies
        const outline = await page.evaluate((name) => {
          const { outlineStyle, outlineWidth } = getComputedStyle(
            document.getElementById(name).shadowRoot.querySelector('.wrap, .track, .box, .glass, button, a'),
          );
          return `${outlineStyle} ${outlineWidth}`;
        }, id);
        assert.equal(outline, 'solid 3px', id);
      }
    });
  }

  test('el contorno de los controles solo es marcado si el sistema pide más contraste', async () => {
    const FIELDS = `${MARKUP}<misty-select id="l"><option>A</option></misty-select>`;
    const alpha = async (options) => {
      const page = await mount(openLab, FIELDS, options);
      return page.evaluate(() =>
        ['i', 'l', 'c', 't'].map((id) => {
          const color = getComputedStyle(document.getElementById(id).shadowRoot.querySelector('.wrap, .box, .track')).borderTopColor;
          return Number(color.match(/(?:^rgba.*,|\/) ?([\d.]+)\)$/)?.[1] ?? 1);
        }),
      );
    };
    for (const [colorScheme, line] of [['light', 0.1], ['dark', 0]]) {
      const [input, select, checkbox, toggle] = await alpha({ colorScheme });
      assert.deepEqual([input, select], [line, line], `campos, ${colorScheme}`);
      assert.ok(checkbox > 0 && checkbox < 0.3 && toggle === checkbox, `borde suave, ${colorScheme}: ${checkbox} y ${toggle}`);
    }
    for (const value of await alpha({ contrast: 'more' })) assert.ok(value > 0.5, `más contraste: ${value}`);
    for (const value of await alpha({ forcedColors: 'active' })) assert.equal(value, 1, 'colores forzados');
  });

  test('se distingue si un control está marcado', async () => {
    const page = await mount(openLab, MARKUP, { forcedColors: 'active' });
    const background = (id, part) =>
      page.evaluate(
        ([name, selector]) => getComputedStyle(document.getElementById(name).shadowRoot.querySelector(selector)).backgroundColor,
        [id, part],
      );
    assert.notEqual(await background('t', '.track'), await background('t1', '.track'));
    assert.notEqual(await background('t1', '.thumb'), await background('t1', '.track'));
    assert.notEqual(await background('t', '.thumb'), await background('t', '.track'));
    assert.notEqual(await background('c', '.box'), await background('c1', '.box'));
    for (const [id, part] of [['t1', '.track'], ['c1', '.box']]) {
      const rest = await background(id, part);
      await page.hover(`#${id}`);
      assert.equal(await background(id, part), rest, `${id}, con el ratón encima`);
    }
  });
});
