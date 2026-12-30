/** `misty-select` se comporta como un `<select>` nativo, con una lista propia o con la del sistema. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, PARALLEL, eventually, keyboard, mount, useLab } from './helpers.mjs';

const OPTIONS = `<option value="a">Álava</option><option value="b" disabled>Badajoz</option><option value="c">Cádiz</option>
  <option value="n">New York</option><option value="m">Madrid</option><option value="o">Málaga</option>`;
const MANY = Array.from({ length: 40 }, (_, i) => `<option value="${i}">Opción ${i}</option>`).join('');
const get = (page, id, name) => page.evaluate(([i, n]) => document.getElementById(i)[n], [id, name]);
const set = (page, id, values) =>
  page.evaluate(
    async ([i, v]) => {
      const el = Object.assign(document.getElementById(i), v);
      await el.updateComplete;
    },
    [id, values],
  );
const formData = (page) => page.evaluate(() => [...new FormData(document.getElementById('f'))]);
const combobox = (page, id) => page.locator(`#${id}`).getByRole('combobox');
const text = (page, id) => combobox(page, id).innerText();
const isExpanded = async (page, id) => (await combobox(page, id).getAttribute('aria-expanded')) === 'true';
/** Text of the option the keyboard is on, as announced, or `null` with the list closed. */
const active = (page, id) =>
  page.evaluate((i) => {
    const root = document.getElementById(i).shadowRoot;
    const option = root.getElementById(root.querySelector('[role=combobox]').getAttribute('aria-activedescendant'));
    return option && option.innerText.trim();
  }, id);
/** Keeps the `input` and `change` events that reach the document, with the value and the form data at that time. */
const recordChanges = (page) =>
  page.evaluate(() => {
    window.changes = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (e) => {
        const form = document.getElementById('f');
        window.changes.push([type, e.target.value, e.composed, form ? new FormData(form).get(e.target.name) : null]);
      });
    }
  });
const changes = (page) => page.evaluate(() => window.changes);
/** Where the field and the list are, and the size of the window. */
const boxes = (page, id) =>
  page.evaluate((i) => {
    const root = document.getElementById(i).shadowRoot;
    const box = (selector) => root.querySelector(selector).getBoundingClientRect().toJSON();
    return { field: box('.wrap'), list: box('.list'), width: document.documentElement.clientWidth, height: innerHeight };
  }, id);
const assertInside = ({ list, width, height }) =>
  assert.ok(list.top >= 0 && list.left >= 0 && list.right <= width && list.bottom <= height && list.height > 0, JSON.stringify(list));
/** Id of the element with the focus, or of the component that has it inside. */
const focusedId = (page) => page.evaluate(() => document.activeElement?.id);

for (const engine of Object.keys(ENGINES)) {
  describe(`select · ${engine}`, PARALLEL, () => {
    const openLab = useLab(engine);

    test('el valor inicial es el de un <select> nativo', async () => {
      const page = await mount(
        openLab,
        `<misty-select id="first"><option disabled>Cero</option><option> Uno  y medio </option><option>Dos</option></misty-select>
          <misty-select id="chosen">${OPTIONS.replace('value="c"', 'value="c" selected')}</misty-select>
          <misty-select id="empty" placeholder="Elige">${OPTIONS}</misty-select>
          <misty-select id="both" placeholder="Elige">${OPTIONS.replace('value="c"', 'value="c" selected')}</misty-select>
          <misty-select id="attr" value="m">${OPTIONS.replace('value="c"', 'value="c" selected')}</misty-select>
          <misty-select id="none"></misty-select>`,
      );
      const ids = ['first', 'chosen', 'empty', 'both', 'attr', 'none'];
      assert.deepEqual(await Promise.all(ids.map((id) => get(page, id, 'value'))), ['Uno y medio', 'c', '', 'c', 'm', '']);
      assert.deepEqual(await Promise.all(ids.map((id) => text(page, id))), ['Uno y medio', 'Cádiz', 'Elige', 'Cádiz', 'Madrid', '']);
    });

    test('`value` se puede asignar antes de que existan las opciones, y al vuelo', async () => {
      const page = await mount(openLab, '<div id="host"></div>');
      const seen = await page.evaluate(async (options) => {
        const select = Object.assign(document.createElement('misty-select'), { id: 's', value: 'c' });
        const values = [select.value];
        document.getElementById('host').append(select);
        await select.updateComplete;
        select.innerHTML = options;
        values.push(select.value);
        select.value = 'nadie';
        values.push(select.value);
        select.append(new Option('Nadie', 'nadie'));
        values.push(select.value);
        select.append(new Option('Nuevo', 'nuevo', true, true));
        values.push(select.value);
        select.value = '';
        values.push(select.value);
        select.value = 'm';
        await select.updateComplete;
        return values;
      }, OPTIONS);
      assert.deepEqual(seen, ['c', 'c', '', 'nadie', 'nuevo', '']);
      assert.equal(await text(page, 's'), 'Madrid');
    });

    test('se actualiza cuando las opciones cambian', async () => {
      const page = await mount(openLab, `<form id="f"><misty-select id="s" name="s">${OPTIONS}</misty-select></form>`);
      const change = async (code) => {
        await page.evaluate(async (body) => {
          const s = document.getElementById('s');
          new Function('s', body)(s);
          await s.updateComplete;
        }, code);
        return [await get(page, 's', 'value'), await text(page, 's'), (await formData(page))[0]?.[1]];
      };
      assert.deepEqual(await change('s.children[0].textContent = "Araba"'), ['a', 'Araba', 'a']);
      assert.deepEqual(await change('s.children[0].firstChild.data = "Vitoria"'), ['a', 'Vitoria', 'a']);
      assert.deepEqual(await change('s.children[0].value = "v"'), ['v', 'Vitoria', 'v']);
      assert.deepEqual(await change('s.prepend(new Option("Otra", "x"))'), ['v', 'Vitoria', 'v']);
      assert.deepEqual(await change('s.children[1].remove()'), ['x', 'Otra', 'x']);
      assert.deepEqual(await change('s.children[2].setAttribute("selected", "")'), ['c', 'Cádiz', 'c']);
      assert.deepEqual(await change('s.replaceChildren()'), ['', '', '']);
      assert.deepEqual(await change('s.append(new Option("Sola", "y"))'), ['y', 'Sola', 'y']);
    });

    test('elegir emite `input` y `change` una vez, con el formulario al día; asignar por código, no', async () => {
      const page = await mount(openLab, `<form id="f"><misty-select id="s" name="s">${OPTIONS}</misty-select></form>`);
      await recordChanges(page);
      const pick = async (name) => {
        await combobox(page, 's').click();
        await page.locator('#s').getByRole('option', { name }).click();
      };
      await pick('Cádiz');
      const expected = [['input', 'c', true, 'c'], ['change', 'c', true, 'c']];
      assert.deepEqual(await changes(page), expected);
      assert.equal(await isExpanded(page, 's'), false);
      await pick('Cádiz');
      await set(page, 's', { value: 'm' });
      await page.evaluate(() => document.getElementById('f').reset());
      assert.deepEqual(await changes(page), expected);
      assert.equal(await get(page, 's', 'value'), 'a');
      // A disabled one does nothing, and the list stays open.
      await combobox(page, 's').click();
      await page.locator('#s').getByRole('option', { name: 'Badajoz' }).click({ force: true });
      assert.deepEqual([await isExpanded(page, 's'), await get(page, 's', 'value')], [true, 'a']);
    });

    test('teclado: abrir, moverse, elegir y salir', async () => {
      const page = await mount(openLab, `<misty-select id="s" placeholder="Elige">${OPTIONS}</misty-select><input id="next" />`);
      await recordChanges(page);
      const press = async (...keys) => {
        for (const key of keys) await page.keyboard.press(key);
        await get(page, 's', 'updateComplete');
        return [await active(page, 's'), await get(page, 's', 'value')];
      };
      await page.evaluate(() => document.getElementById('s').focus());
      assert.deepEqual(await press('ArrowDown'), ['Álava', '']);
      assert.deepEqual(await press('ArrowDown'), ['Cádiz', '']); // skips the disabled one
      assert.deepEqual(await press('ArrowUp', 'ArrowUp'), ['Álava', '']);
      assert.deepEqual(await press('End'), ['Málaga', '']);
      assert.deepEqual(await press('ArrowDown'), ['Málaga', '']);
      assert.deepEqual(await press('Home'), ['Álava', '']);
      assert.deepEqual(await press('PageDown'), ['Málaga', '']);
      assert.deepEqual(await press('PageUp'), ['Álava', '']);
      assert.deepEqual(await press('ArrowDown', 'Escape'), [null, '']);
      assert.equal(await focusedId(page), 's');
      assert.deepEqual(await changes(page), []);

      assert.deepEqual(await press('Enter', 'ArrowDown', 'Enter'), [null, 'c']);
      assert.deepEqual(await press('Space'), ['Cádiz', 'c']);
      assert.deepEqual(await press('ArrowDown', 'Space'), [null, 'n']);
      assert.deepEqual(await press('Alt+ArrowDown'), ['New York', 'n']);
      assert.deepEqual(await press('ArrowDown', 'Alt+ArrowUp'), [null, 'm']);
      assert.deepEqual(await press('End'), ['Málaga', 'm']);
      assert.deepEqual(await press('Escape', 'Home'), ['Álava', 'm']);
      assert.deepEqual(await press('Tab'), [null, 'a']);
      assert.equal(await focusedId(page), 'next');
      assert.equal((await changes(page)).length, 8);
    });

    test('PageDown y PageUp saltan diez y la opción activa siempre está a la vista', async () => {
      const page = await mount(openLab, `<misty-select id="s">${MANY}</misty-select>`);
      const isVisible = () =>
        page.evaluate(() => {
          const root = document.getElementById('s').shadowRoot;
          const [list, option] = ['.list', '.option.active'].map((s) => root.querySelector(s).getBoundingClientRect());
          return option.top >= list.top && option.bottom <= list.bottom;
        });
      await combobox(page, 's').focus();
      for (const [key, name] of [['Enter', 0], ['PageDown', 10], ['PageDown', 20], ['ArrowUp', 19], ['End', 39], ['PageUp', 29], ['Home', 0]]) {
        await page.keyboard.press(key);
        await eventually(async () => assert.equal(await active(page, 's'), `Opción ${name}`));
        assert.equal(await isVisible(), true, `${key} → ${name}`);
      }
      // Opening it again shows the chosen one.
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await eventually(async () => assert.equal(await isVisible(), true));
    });

    test('escribir busca, sin distinguir acentos ni mayúsculas', async () => {
      const page = await mount(openLab, `<misty-select id="s" placeholder="Elige">${OPTIONS}</misty-select>`);
      await combobox(page, 's').focus();
      const type = async (keys) => {
        await page.waitForTimeout(700); // a new search
        await page.keyboard.type(keys);
        await get(page, 's', 'updateComplete');
        return active(page, 's');
      };
      assert.equal(await type('a'), 'Álava');
      assert.equal(await type('m'), 'Madrid');
      assert.equal(await type('m'), 'Málaga');
      assert.equal(await type('mm'), 'Málaga'); // twice: Madrid and back
      assert.equal(await type('MAL'), 'Málaga');
      assert.equal(await type('new y'), 'New York'); // the space is part of the search
      assert.equal(await get(page, 's', 'value'), '');
      assert.equal(await type('b'), 'New York'); // disabled
      assert.equal(await type('c '), null); // here it chooses
      assert.equal(await get(page, 's', 'value'), 'c');
      // Shortcuts are not searches.
      await page.waitForTimeout(700);
      await page.keyboard.press('Control+m');
      assert.equal(await isExpanded(page, 's'), false);
    });

    test('el ratón señala al moverse, pero quieto no le quita el sitio al teclado', async () => {
      const page = await mount(openLab, `<misty-select id="s">${MANY}</misty-select>`);
      await combobox(page, 's').click();
      await page.locator('#s').getByRole('option', { name: 'Opción 2', exact: true }).hover();
      await eventually(async () => assert.equal(await active(page, 's'), 'Opción 2'));
      for (let i = 0; i < 12; i += 1) await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(300); // the list scrolled under the mouse
      assert.equal(await active(page, 's'), 'Opción 14');
      assert.equal(await get(page, 's', 'value'), '0');
    });

    test('se cierra sin elegir al pulsar fuera, en el propio campo o al perder el foco', async () => {
      const page = await mount(
        openLab,
        `<misty-select id="s">${OPTIONS}</misty-select><p id="out" style="margin-top: 300px">Fuera</p><input id="next" />`,
      );
      const ways = {
        fuera: () => page.click('#out'),
        campo: () => combobox(page, 's').click(),
        foco: () => page.evaluate(() => document.getElementById('next').focus()),
        código: () => page.evaluate(() => document.getElementById('s').click()),
        deshabilitar: () => set(page, 's', { disabled: true }),
      };
      for (const [name, close] of Object.entries(ways)) {
        await combobox(page, 's').click();
        await page.keyboard.press('ArrowDown');
        assert.equal(await isExpanded(page, 's'), true, name);
        await close();
        await eventually(async () => assert.equal(await isExpanded(page, 's'), false, name));
        await page.waitForTimeout(50);
        assert.equal(await isExpanded(page, 's'), false, name);
        assert.equal(await get(page, 's', 'value'), 'a', name);
      }
    });

    test('formulario: datos, `reset` aunque se haya movido y restauración', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-select id="s" name="s">${OPTIONS.replace('value="c"', 'value="c" selected')}</misty-select>
          <misty-select id="p" name="p" placeholder="Elige">${OPTIONS}</misty-select>
          <misty-select id="v" name="v" value="m">${OPTIONS}</misty-select>
          <misty-select id="d" name="d" disabled>${OPTIONS}</misty-select><misty-select id="x">${OPTIONS}</misty-select></form>`,
      );
      const initial = [['s', 'c'], ['p', ''], ['v', 'm']];
      assert.deepEqual(await formData(page), initial);
      for (const id of ['s', 'p', 'v']) await set(page, id, { value: 'o' });
      assert.deepEqual(await formData(page), [['s', 'o'], ['p', 'o'], ['v', 'o']]);
      const after = await page.evaluate(async () => {
        const form = document.getElementById('f');
        const controls = [...form.children];
        for (const el of controls) form.append(el);
        const moved = [...new FormData(form)];
        form.reset();
        await Promise.all(controls.map((el) => el.updateComplete));
        return [moved, [...new FormData(form)]];
      });
      assert.deepEqual(after, [[['s', 'o'], ['p', 'o'], ['v', 'o']], initial]);
      await page.evaluate(() => document.getElementById('s').formStateRestoreCallback('n', 'restore'));
      assert.equal(await get(page, 's', 'value'), 'n');
    });

    test('el navegador recuerda lo elegido al volver atrás', async () => {
      // A page of its own: the browser restores what comes with the page, not what a script adds.
      const page = await openLab();
      const select = page.locator('#seleccion misty-select').first();
      await select.evaluate((el) => (el.value = 'eu'));
      await page.evaluate(() => (location.href = '/favicon.svg'));
      await page.waitForURL('**/favicon.svg');
      await page.goBack({ waitUntil: 'networkidle' });
      await page.waitForFunction(() => !document.querySelector(':not(:defined)'));
      await eventually(async () => assert.equal(await select.evaluate((el) => el.value), 'eu'));
    });

    test('`required`, `error` y `disabled`, también desde un <fieldset>', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><fieldset id="g"><misty-select id="s" name="s" label="Ciudad" placeholder="Elige" required>${OPTIONS}</misty-select></fieldset></form>`,
      );
      const validity = () =>
        page.evaluate(() => {
          const { validity: v, validationMessage: message } = document.getElementById('s');
          return [v.valid, v.valueMissing, v.customError, Boolean(message)];
        });
      assert.deepEqual(await validity(), [false, true, false, true]);
      await page.evaluate(() => document.getElementById('f').reportValidity());
      assert.equal(await focusedId(page), 's');
      await set(page, 's', { value: 'c' });
      assert.deepEqual(await validity(), [true, false, false, false]);
      await set(page, 's', { error: 'Ocupado' });
      assert.deepEqual(await validity(), [false, false, true, true]);
      assert.equal(await get(page, 's', 'validationMessage'), 'Ocupado');
      await set(page, 's', { error: null });

      await page.evaluate(() => (document.getElementById('g').disabled = true));
      assert.deepEqual(await formData(page), []);
      await page.evaluate(() => document.activeElement.blur());
      await combobox(page, 's').click({ force: true });
      await page.locator('#s .label').click({ force: true });
      await page.evaluate(() => document.getElementById('s').focus());
      assert.deepEqual([await isExpanded(page, 's'), await focusedId(page)], [false, '']);
      assert.equal(await combobox(page, 's').getAttribute('aria-disabled'), 'true');
      await page.evaluate(() => (document.getElementById('g').disabled = false));
      assert.deepEqual(await formData(page), [['s', 'c']]);
      await combobox(page, 's').click();
      assert.equal(await isExpanded(page, 's'), true);
    });

    test('nombre, descripción y estados; un <label> externo lo nombra y le da el foco', async () => {
      const page = await mount(
        openLab,
        `<misty-select id="own" label="País" helper="Ayuda" required>${OPTIONS}</misty-select>
          <misty-select id="aria" aria-label="Ciudad" error="Falta">${OPTIONS}</misty-select>
          <label for="ext" id="l">Fuera</label><misty-select id="ext">${OPTIONS}</misty-select>
          <label id="w">Dentro <misty-select id="in">${OPTIONS}</misty-select></label>
          <misty-select id="off" label="Apagado" disabled>${OPTIONS}</misty-select>`,
      );
      const names = { own: 'País', aria: 'Ciudad', ext: 'Fuera', in: 'Dentro', off: 'Apagado' };
      for (const [id, name] of Object.entries(names)) {
        assert.equal(await page.locator(`#${id}`).getByRole('combobox', { name, exact: true }).count(), 1, name);
      }
      await page.click('#l');
      assert.deepEqual([await focusedId(page), await isExpanded(page, 'ext')], ['ext', false]);
      await page.locator('#w').click({ position: { x: 5, y: 5 } });
      assert.deepEqual([await focusedId(page), await isExpanded(page, 'in')], ['in', false]);
      await combobox(page, 'in').click();
      assert.equal(await isExpanded(page, 'in'), true);
      await page.locator('#in').getByRole('option', { name: 'Madrid' }).click();
      assert.deepEqual([await get(page, 'in', 'value'), await isExpanded(page, 'in')], ['m', false]);
      await page.locator('#own .label').click();
      assert.deepEqual([await focusedId(page), await isExpanded(page, 'own')], ['own', false]);

      if (engine !== 'chromium') return;
      // Playwright works out the names itself; this is what the browser tells a screen reader.
      const session = await page.context().newCDPSession(page);
      const read = async () => {
        const { nodes } = await session.send('Accessibility.getFullAXTree');
        return nodes.filter((n) => n.role?.value === 'combobox').map((n) => {
          const state = Object.fromEntries((n.properties ?? []).map((p) => [p.name, p.value.value]));
          return [n.name.value.trim(), n.value?.value, n.description?.value ?? '', String(state.invalid), Boolean(state.required), Boolean(state.disabled), Boolean(state.expanded)];
        });
      };
      await combobox(page, 'own').click();
      const all = await read();
      for (const expected of [
        ['País', 'Álava', 'Ayuda', 'false', true, false, true],
        ['Ciudad', 'Álava', 'Falta', 'true', false, false, false],
        ['Fuera', 'Álava', '', 'false', false, false, false],
        ['Dentro', 'Madrid', '', 'false', false, false, false],
        ['Apagado', 'Álava', '', 'false', false, true, false],
      ]) {
        assert.deepEqual(all.find(([name]) => name === expected[0]), expected);
      }
    });

    test('mide lo mismo que `misty-input`, también en iOS', async () => {
      const page = await mount(
        openLab,
        `<misty-input id="i" label="Uno" helper="Ayuda"></misty-input><misty-select id="s" label="Uno" helper="Ayuda">${OPTIONS}</misty-select>`,
      );
      const measure = () =>
        page.evaluate(() =>
          ['i', 's'].map((id) => {
            const el = document.getElementById(id);
            const wrap = el.shadowRoot.querySelector('.wrap');
            const { height, borderRadius, borderColor, backgroundColor } = getComputedStyle(wrap);
            const inner = el.shadowRoot.querySelector('input, [role=combobox]');
            return [el.offsetHeight, height, borderRadius, borderColor, backgroundColor, getComputedStyle(inner).fontSize, inner.offsetHeight];
          }),
        );
      const [input, select] = await measure();
      assert.deepEqual(select, input);
      assert.deepEqual(select.slice(-2), ['14px', 36]);
      // No desktop engine matches the iOS condition, so its rules are applied by hand.
      await page.evaluate(() => {
        for (const id of ['i', 's']) {
          const { shadowRoot, constructor } = document.getElementById(id);
          const rules = constructor.elementStyles.flatMap(({ styleSheet }) => [...styleSheet.cssRules]).filter((r) => r instanceof CSSSupportsRule);
          const sheet = new CSSStyleSheet();
          sheet.replaceSync(rules.flatMap((rule) => [...rule.cssRules].map((r) => r.cssText)).join(''));
          shadowRoot.adoptedStyleSheets.push(sheet);
        }
      });
      const [inputOnIos, selectOnIos] = await measure();
      assert.deepEqual(selectOnIos, inputOnIos);
      assert.deepEqual(selectOnIos.slice(-2), ['16px', 36]);
    });

    test('elegir otra opción no cambia su ancho ni mueve lo que tiene al lado', async () => {
      const page = await mount(
        openLab,
        `<div style="display: flex"><misty-select id="s"><option>Corta</option><option>Una opción bastante más larga</option></misty-select><b id="b">x</b></div>`,
      );
      const left = () => page.evaluate(() => document.getElementById('b').getBoundingClientRect().left);
      const before = await left();
      await set(page, 's', { value: 'Una opción bastante más larga' });
      assert.equal(await left(), before);
      const clipped = await page.evaluate(() => {
        const value = document.getElementById('s').shadowRoot.querySelector('.value');
        return value.scrollWidth > value.clientWidth;
      });
      assert.equal(clipped, false);
    });

    test('la lista cabe siempre en la ventana: debajo, encima o con desplazamiento', async () => {
      const page = await mount(
        openLab,
        `<misty-select id="top">${OPTIONS}</misty-select>
          <misty-select id="low" style="position: absolute; bottom: 10px; left: 20px; width: 200px">${OPTIONS}</misty-select>
          <misty-select id="many" style="position: absolute; top: 45%; left: 20px; width: 200px">${MANY}</misty-select>
          <misty-select id="side" style="position: absolute; top: 90px; right: 4px; width: 60px"><option>x</option><option>${'larguísima '.repeat(12)}</option></misty-select>`,
      );
      const open = async (id) => {
        await combobox(page, id).focus();
        await page.keyboard.press('Enter');
        const result = await boxes(page, id);
        assertInside(result);
        await page.keyboard.press('Escape');
        return result;
      };
      const top = await open('top');
      assert.ok(top.list.top > top.field.bottom && Math.abs(top.list.left - top.field.left) < 1 && Math.abs(top.list.width - top.field.width) < 1);
      const low = await open('low');
      assert.ok(low.list.bottom < low.field.top && low.field.top - low.list.bottom < 12);
      const many = await open('many');
      assert.ok(many.list.top > many.field.bottom || many.list.bottom < many.field.top);
      const side = await open('side');
      assert.ok(side.list.width > side.field.width);
      // In a very low window it shrinks and scrolls.
      await page.setViewportSize({ width: 390, height: 220 });
      await open('top');
    });

    test('la lista sigue al campo cuando algo se desplaza, y se cierra si el campo desaparece', async () => {
      const page = await openLab();
      await page.evaluate(async (options) => {
        document.documentElement.style.scrollBehavior = 'auto';
        document.body.innerHTML = `<div style="height: 300px"></div><misty-select id="s">${options}</misty-select>
          <div id="box" style="height: 260px; overflow: auto"><div style="height: 100px"></div><misty-select id="n">${options}</misty-select><div style="height: 900px"></div></div>
          <div style="height: 2000px"></div>`;
        await document.getElementById('n').updateComplete;
        scrollTo(0, 0);
      }, OPTIONS);
      const gap = async (id) => {
        const { field, list } = await boxes(page, id);
        return Math.round(list.top > field.top ? list.top - field.bottom : field.top - list.bottom);
      };
      await combobox(page, 's').click();
      assert.equal(await gap('s'), 8);
      await page.evaluate(() => scrollBy(0, 120));
      // The page moves it by itself, without waiting for the next frame.
      assert.equal(await gap('s'), 8);
      await page.waitForTimeout(100);
      assert.equal(await gap('s'), 8);
      assertInside(await boxes(page, 's'));
      await page.evaluate(() => document.body.firstElementChild.style.setProperty('height', '260px'));
      await eventually(async () => assert.equal(await gap('s'), 8));
      await page.evaluate(() => scrollTo(0, 1500));
      await eventually(async () => assert.equal(await isExpanded(page, 's'), false));

      await page.evaluate(() => scrollTo(0, 200));
      await combobox(page, 'n').click();
      await page.evaluate(() => document.getElementById('box').scrollBy(0, 40));
      await eventually(async () => assert.equal(await gap('n'), 8));
      await page.evaluate(() => document.getElementById('box').scrollBy(0, 500));
      await eventually(async () => assert.equal(await isExpanded(page, 'n'), false));
      // A key brings it back into view.
      await page.keyboard.press('ArrowDown');
      await eventually(async () => assertInside(await boxes(page, 'n')));
      assert.equal(await isExpanded(page, 'n'), true);
    });

    test('dentro de una superficie, la lista conserva su opacidad y su desenfoque', async () => {
      const page = await mount(
        openLab,
        `<misty-select id="s">${OPTIONS}</misty-select><misty-surface><misty-select id="n">${OPTIONS}</misty-select></misty-surface>`,
      );
      const styles = await page.evaluate(() =>
        ['s', 'n'].map((id) => {
          const style = getComputedStyle(document.getElementById(id).shadowRoot.querySelector('.list'));
          return [style.backgroundColor, style.backdropFilter || style.webkitBackdropFilter];
        }),
      );
      assert.deepEqual(styles[1], styles[0]);
      assert.match(styles[0][1], /blur/);
    });

    test('dentro de otro popover, abrir, elegir y Escape no cierran el de fuera', async () => {
      const page = await mount(openLab, `<div id="pop" popover style="inset: 40px auto auto 20px; width: 300px"><misty-select id="s">${OPTIONS}</misty-select></div>`);
      const outer = () => page.evaluate(() => document.getElementById('pop').matches(':popover-open'));
      await page.evaluate(() => document.getElementById('pop').showPopover());
      await combobox(page, 's').click();
      assert.deepEqual([await outer(), await isExpanded(page, 's')], [true, true]);
      await page.keyboard.press('Escape');
      assert.deepEqual([await outer(), await isExpanded(page, 's')], [true, false]);
      await combobox(page, 's').click();
      await page.locator('#s').getByRole('option', { name: 'Madrid' }).click();
      assert.deepEqual([await outer(), await get(page, 's', 'value')], [true, 'm']);
    });

    test('quitarlo con la lista abierta no deja nada a medias', async () => {
      const page = await mount(openLab, `<div id="host"><misty-select id="s">${OPTIONS}</misty-select></div>`);
      await combobox(page, 's').click();
      await page.evaluate(() => {
        const s = document.getElementById('s');
        s.remove();
        document.getElementById('host').append(s);
      });
      await eventually(async () => assert.equal(await isExpanded(page, 's'), false));
      await combobox(page, 's').click();
      assert.equal(await isExpanded(page, 's'), true);
      assertInside(await boxes(page, 's'));
      assert.deepEqual(page.errors, []);
    });

    test('con Enter en un campo vecino, el formulario se envía como con un <select> nativo', async () => {
      const page = await mount(openLab, `<form id="f"><misty-input id="i"></misty-input><misty-select>${OPTIONS}</misty-select></form>`);
      await page.evaluate(() => {
        window.sent = 0;
        document.getElementById('f').addEventListener('submit', (e) => (e.preventDefault(), (window.sent += 1)));
      });
      await page.locator('#i').click();
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => window.sent), 1);
      assert.equal(await page.evaluate(() => 'select' in document.querySelector('misty-select')), false);
    });

    test('el texto de una opción nunca se interpreta como HTML', async () => {
      const page = await mount(openLab, '<misty-select id="s"><option>&lt;img src=x onerror="window.ran=1"&gt;</option></misty-select>');
      await combobox(page, 's').click();
      assert.equal(await page.locator('#s').getByRole('option').innerText(), '<img src=x onerror="window.ran=1">');
      assert.equal(await page.evaluate(() => window.ran), undefined);
    });

    test('abrir una lista cierra la que estaba abierta', async () => {
      const page = await mount(openLab, `<misty-select id="a">${OPTIONS}</misty-select><misty-select id="b">${OPTIONS}</misty-select>`);
      await combobox(page, 'a').focus();
      await page.keyboard.press('Enter');
      assert.equal(await isExpanded(page, 'a'), true);
      await combobox(page, 'b').focus();
      await page.keyboard.press('Enter');
      await eventually(async () => assert.deepEqual([await isExpanded(page, 'a'), await isExpanded(page, 'b')], [false, true]));
    });

    test('un contenedor que recorta no recorta la lista', async () => {
      const page = await mount(
        openLab,
        `<misty-surface padding="none" style="overflow: hidden; height: 40px"><misty-select id="s">${OPTIONS}</misty-select></misty-surface>`,
      );
      await combobox(page, 's').click();
      await page.locator('#s').getByRole('option', { name: 'Málaga' }).click();
      assert.equal(await get(page, 's', 'value'), 'o');
    });

    test('con el teclado del teléfono abierto, la lista cabe en lo que queda a la vista', async () => {
      const page = await mount(openLab, `<misty-select id="s" style="margin-top: 230px">${OPTIONS}</misty-select>`);
      await keyboard(page, { height: 320 });
      await combobox(page, 's').focus();
      await page.keyboard.press('Enter');
      const { field, list } = await boxes(page, 's');
      assert.ok(list.bottom < field.top && list.top >= 0, JSON.stringify({ field, list }));
    });
  });

  describe(`select del sistema · ${engine}`, PARALLEL, () => {
    const openLab = useLab(engine);
    /** A browser without popovers, as Safari 16. */
    const old = { init: { script: () => delete HTMLElement.prototype.popover } };
    const native = (page, id) => page.locator(`#${id} select`);

    test('sin popovers, usa un <select> nativo con el mismo comportamiento', async () => {
      const page = await mount(
        openLab,
        `<form id="f"><misty-select id="s" name="s" label="Ciudad" helper="Ayuda" placeholder="Elige" required>${OPTIONS}</misty-select>
          <misty-select id="p" name="p">${OPTIONS}</misty-select></form>
          <label for="x">Fuera</label><misty-select id="x" error="Falta" disabled>${OPTIONS}</misty-select>`,
        old,
      );
      await recordChanges(page);
      assert.equal(await page.locator('#s [role=listbox]').count(), 0);
      assert.deepEqual([await get(page, 's', 'value'), await get(page, 'p', 'value')], ['', 'a']);
      assert.equal(await page.evaluate(() => document.getElementById('s').validity.valueMissing), true);
      assert.equal(await page.getByRole('combobox', { name: 'Ciudad' }).count(), 1);
      assert.equal(await native(page, 'x').isDisabled(), true);
      assert.equal(await page.getByRole('combobox', { name: 'Fuera' }).count(), 1);

      await native(page, 's').selectOption({ label: 'Cádiz' });
      assert.deepEqual(await changes(page), [['input', 'c', true, 'c'], ['change', 'c', true, 'c']]);
      assert.deepEqual(await formData(page), [['s', 'c'], ['p', 'a']]);
      assert.equal(await page.evaluate(() => document.getElementById('f').checkValidity()), true);

      // From code, or on reset, the native select shows the same option.
      const shown = (id) => native(page, id).evaluate((el) => el.selectedOptions[0]?.text);
      await set(page, 'p', { value: 'm' });
      assert.equal(await shown('p'), 'Madrid');
      await page.evaluate(() => document.querySelector('#p option[value="m"]').remove());
      await set(page, 'p', {});
      assert.equal(await shown('p'), 'Álava');
      await page.evaluate(() => document.getElementById('f').reset());
      await set(page, 's', {});
      assert.deepEqual([await get(page, 's', 'value'), await shown('s')], ['', 'Elige']);
      assert.equal((await changes(page)).length, 2);
      await page.evaluate(() => document.getElementById('s').focus());
      assert.equal(await focusedId(page), 's');
      assert.deepEqual(page.errors, []);
    });

    test('sin popovers, mide y se ve como misty-input', async () => {
      const markup = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px"><misty-input id="i" label="A" value="Álava"></misty-input>
        <misty-select id="s" label="A">${OPTIONS}</misty-select></div>`;
      const page = await mount(openLab, markup, old);
      const [input, select] = await page.evaluate(() =>
        [['i', 'input'], ['s', 'select']].map(([id, inner]) => {
          const el = document.getElementById(id);
          const { fontSize, color, height, paddingLeft } = getComputedStyle(el.shadowRoot.querySelector(inner));
          const { top, width, height: whole } = el.getBoundingClientRect();
          return { fontSize, color, height, paddingLeft, top, width, whole };
        }),
      );
      assert.deepEqual(select, input);
    });
  });
}

describe('select · alto contraste', PARALLEL, () => {
  const openLab = useLab('chromium');

  test('se ven el foco, la opción activa y el borde de la lista', async () => {
    const page = await mount(openLab, `<misty-select id="s">${OPTIONS}</misty-select>`, { forcedColors: 'active' });
    const style = (selector, name) =>
      page.evaluate(([s, n]) => getComputedStyle(document.getElementById('s').shadowRoot.querySelector(s))[n], [selector, name]);
    await combobox(page, 's').focus();
    await page.keyboard.press('Enter');
    assert.match(await style('.wrap', 'outline'), /solid 3px/);
    assert.notEqual(await style('.option.active', 'backgroundColor'), await style('.option:not(.active)', 'backgroundColor'));
    assert.notEqual(await style('.list', 'borderColor'), await style('.list', 'backgroundColor'));
  });
});
