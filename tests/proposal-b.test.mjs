/** Propuesta B: `misty-select` con lista propia y `misty-dialog` compuesto. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, PARALLEL, eventually, mount, useLab } from './helpers.mjs';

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
const isShown = (page, id) => page.evaluate((i) => document.getElementById(i).shadowRoot.querySelector('dialog').matches(':modal'), id);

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
  });

  describe(`diálogo · ${engine}`, PARALLEL, () => {
    const openLab = useLab(engine);
    const recordEvents = (page, id) =>
      page.evaluate((i) => {
        const el = document.getElementById(i);
        window.log = [];
        for (const type of ['cancel', 'close']) {
          el.addEventListener(type, () => window.log.push([type, el.open, el.hasAttribute('open'), el.returnValue]));
        }
      }, id);
    const log = (page) => page.evaluate(() => window.log);

    test('`open`, `showModal()` y `close()` dicen siempre lo mismo', async () => {
      const page = await mount(openLab, '<misty-dialog id="d" heading="Hola">Texto</misty-dialog>');
      await recordEvents(page, 'd');
      const state = () => page.evaluate(() => { const d = document.getElementById('d'); return [d.open, d.hasAttribute('open')]; });
      const run = (code) => page.evaluate(async (body) => { const d = document.getElementById('d'); new Function('d', body)(d); await d.updateComplete; }, code);
      const steps = [
        ['d.showModal()', true],
        ['d.close("uno")', false],
        ['d.open = true', true],
        ['d.open = false', false],
        ['d.setAttribute("open", "")', true],
        ['d.removeAttribute("open")', false],
        ['d.showModal(); d.showModal()', true],
        ['d.close(); d.close("tarde")', false],
      ];
      let closed = 0;
      for (const [code, open] of steps) {
        await run(code);
        assert.deepEqual([...(await state()), await isShown(page, 'd')], [open, open, open], code);
        if (!open) closed += 1;
        await eventually(async () => assert.equal((await log(page)).length, closed));
      }
      assert.deepEqual((await log(page)).map(([type, open, attribute]) => [type, open, attribute]), Array(4).fill(['close', false, false]));
      assert.deepEqual(page.errors, []);
    });

    test('se abre desde el HTML con `open`', async () => {
      const page = await mount(openLab, '<misty-dialog id="d" open aria-label="Aviso"><misty-button id="b" autofocus>Vale</misty-button></misty-dialog>');
      assert.equal(await isShown(page, 'd'), true);
      await eventually(async () => assert.equal(await focusedId(page), 'b'));
      assert.equal(await page.getByRole('dialog', { name: 'Aviso', exact: true }).count(), 1);
    });

    test('`returnValue` empieza vacío cada vez que se abre', async () => {
      const page = await mount(openLab, '<misty-dialog id="d" heading="Hola">Texto</misty-dialog>');
      await recordEvents(page, 'd');
      await page.evaluate(() => document.getElementById('d').showModal());
      await page.evaluate(() => document.getElementById('d').close('borrar'));
      await eventually(async () => assert.deepEqual((await log(page)).at(-1), ['close', false, false, 'borrar']));
      await page.evaluate(() => document.getElementById('d').showModal());
      await page.keyboard.press('Escape');
      await eventually(async () => assert.deepEqual((await log(page)).at(-1), ['close', false, false, '']));
    });

    test('`cancel` avisa al pulsar Escape o el botón de cierre, y se puede impedir', async () => {
      const page = await mount(openLab, '<misty-dialog id="d" heading="Hola" close-label="Cerrar">Texto</misty-dialog><button id="o">Abrir</button>');
      await page.evaluate(() => {
        window.log = [];
        window.block = true;
        const d = document.getElementById('d');
        document.getElementById('o').addEventListener('click', () => d.showModal());
        d.addEventListener('cancel', (e) => (window.log.push('cancel'), window.block && e.preventDefault()));
        d.addEventListener('close', () => window.log.push('close'));
      });
      const ways = [() => page.keyboard.press('Escape'), () => page.getByRole('button', { name: 'Cerrar', exact: true }).click()];
      for (const dismiss of ways) {
        await page.evaluate(() => ((window.log = []), (window.block = true)));
        await page.click('#o');
        await dismiss();
        await page.waitForTimeout(50);
        assert.deepEqual([await isShown(page, 'd'), await get(page, 'd', 'open'), await log(page)], [true, true, ['cancel']]);
        await page.evaluate(() => (window.block = false));
        await page.locator('#d').getByRole('heading').click();
        await dismiss();
        await eventually(async () => assert.deepEqual(await log(page), ['cancel', 'cancel', 'close']));
        assert.deepEqual([await isShown(page, 'd'), await get(page, 'd', 'open')], [false, false]);
      }
    });

    test('dos Escape seguidos lo cierran siempre, como a un <dialog>, y el evento lo dice', async () => {
      const page = await mount(openLab, '<misty-dialog id="d" heading="Hola">Texto</misty-dialog><button id="o">Abrir</button>');
      await page.evaluate(() => {
        window.log = [];
        const d = document.getElementById('d');
        document.getElementById('o').addEventListener('click', () => d.showModal());
        d.addEventListener('cancel', (e) => (e.preventDefault(), window.log.push(e.cancelable)));
      });
      await page.click('#o');
      // Nothing in between: for the browser, `evaluate` counts as using the page.
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      assert.deepEqual([await get(page, 'd', 'open'), await isShown(page, 'd'), await log(page)], [false, false, [true, false]]);
    });

    test('un campo de archivo o un <dialog> dentro no lo cierran con sus propios eventos', async () => {
      const page = await mount(openLab, '<misty-dialog id="d" heading="Hola"><input type="file" id="i" /></misty-dialog>');
      await recordEvents(page, 'd');
      await page.evaluate(() => {
        document.getElementById('d').showModal();
        for (const type of ['cancel', 'close']) document.getElementById('i').dispatchEvent(new Event(type, { bubbles: true }));
      });
      await page.waitForTimeout(50);
      assert.equal(await get(page, 'd', 'open'), true);
    });

    test('el foco entra al abrir y vuelve a quien lo abrió', async () => {
      const page = await mount(
        openLab,
        `<button id="n">Nativo</button><misty-button id="m">Misty</misty-button><misty-button id="p">Con open</misty-button>
          <misty-dialog id="d" heading="Hola"><p>Texto</p><misty-input id="i" label="Nombre"></misty-input></misty-dialog>
          <misty-dialog id="a" heading="Hola"><misty-input label="Uno"></misty-input><misty-input id="ai" label="Dos" autofocus></misty-input></misty-dialog>`,
      );
      await page.evaluate(() => {
        const d = document.getElementById('d');
        document.getElementById('n').addEventListener('click', () => d.showModal());
        document.getElementById('m').addEventListener('click', () => d.showModal());
        document.getElementById('p').addEventListener('click', () => (d.open = true));
      });
      for (const id of ['n', 'm', 'p']) {
        for (const how of ['mouse', 'keyboard']) {
          if (how === 'mouse') await page.click(`#${id}`);
          else {
            await page.evaluate((i) => document.getElementById(i).focus(), id);
            await page.keyboard.press('Enter');
          }
          assert.equal(await isShown(page, 'd'), true, `${id} ${how}`);
          assert.equal(await focusedId(page), 'd', `${id} ${how}`); // the body of the dialog
          await page.keyboard.press('Escape');
          await eventually(async () => assert.equal(await focusedId(page), id, `${id} ${how}`));
        }
      }
      await page.evaluate(() => document.getElementById('a').showModal());
      assert.equal(await focusedId(page), 'ai');
    });

    test('si la página mueve el foco al cerrar, se respeta', async () => {
      const page = await mount(openLab, '<button id="n">Abrir</button><input id="other" /><misty-dialog id="d" heading="Hola">Texto</misty-dialog>');
      await page.evaluate(() => {
        const d = document.getElementById('d');
        document.getElementById('n').addEventListener('click', () => d.showModal());
        d.addEventListener('close', () => document.getElementById('other').focus());
      });
      await page.click('#n');
      await page.keyboard.press('Escape');
      await eventually(async () => assert.equal(await focusedId(page), 'other'));
    });

    test('lo de detrás queda inerte y no se desplaza; al cerrar o quitarlo, todo vuelve', async () => {
      const page = await mount(openLab, '<button id="n">Detrás</button><misty-dialog id="d" heading="Hola">Texto</misty-dialog><div id="host"></div>');
      const overflow = () => page.evaluate(() => document.documentElement.style.overflow);
      const reachesPage = async () => {
        await page.evaluate(() => (window.clicks = []));
        await page.mouse.click(40, 30);
        return page.evaluate(() => window.clicks.includes('n'));
      };
      assert.equal(await reachesPage(), true);
      for (const leave of ['close', 'remove']) {
        await page.evaluate(() => {
          const d = document.getElementById('d');
          document.getElementById('n').focus();
          d.showModal();
        });
        assert.deepEqual([await reachesPage(), await overflow()], [false, 'hidden']);
        await page.evaluate((how) => document.getElementById('d')[how](), leave);
        assert.deepEqual([await focusedId(page), await reachesPage(), await overflow()], ['n', true, '']);
      }
      assert.deepEqual(page.errors, []);
    });

    test('al ocultarse la barra de desplazamiento, la página no cambia de ancho', async () => {
      const page = await openLab();
      // In the page from the start: WebKit does not give an existing scroll bar another width.
      await page.evaluate(() => {
        const root = document.documentElement;
        root.style.overflow = 'hidden';
        document.head.insertAdjacentHTML('beforeend', '<style>::-webkit-scrollbar { width: 15px }</style>');
        root.getBoundingClientRect();
        root.style.overflow = '';
      });
      const width = () => page.evaluate(() => document.querySelector('.chapter').getBoundingClientRect().width);
      const before = await width();
      await page.evaluate(() => document.getElementById('dialog-form').showModal());
      assert.equal(await width(), before);
      await page.evaluate(() => document.getElementById('dialog-form').close());
      assert.deepEqual([await width(), await page.evaluate(() => document.documentElement.style.paddingRight)], [before, '']);
    });

    test('moverlo abierto lo deja abierto', async () => {
      const page = await mount(openLab, '<button id="n">Detrás</button><misty-dialog id="d" heading="Hola">Texto</misty-dialog><div id="host"></div>');
      await recordEvents(page, 'd');
      await page.evaluate(() => {
        document.getElementById('d').showModal();
        document.getElementById('host').append(document.getElementById('d'));
      });
      await page.waitForTimeout(50);
      assert.deepEqual([await isShown(page, 'd'), await get(page, 'd', 'open'), await log(page)], [true, true, []]);
      await page.keyboard.press('Escape');
      await eventually(async () => assert.equal(await isShown(page, 'd'), false));
      assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
    });

    test('un formulario con `method="dialog"` lo cierra y deja `returnValue`', async () => {
      const page = await mount(
        openLab,
        `<misty-dialog id="d" heading="Hola"><form id="f" method="dialog"><misty-input id="i" name="i"></misty-input>
          <button id="native" value="nativo">Nativo</button><button id="plain">Sin valor</button>
          <misty-button id="misty" type="submit" value="misty">Misty</misty-button></form>
          <form id="g" method="post"><button id="by-button" formmethod="dialog" value="botón">Otro</button></form>
          <misty-button id="outside" slot="footer" type="submit" form="f" value="pie">Pie</misty-button></misty-dialog>`,
      );
      await recordEvents(page, 'd');
      for (const [id, value] of [['native', 'nativo'], ['misty', 'misty'], ['plain', ''], ['by-button', 'botón'], ['outside', 'pie']]) {
        await page.evaluate(() => document.getElementById('d').showModal());
        await page.click(`#${id}`);
        await eventually(async () => assert.deepEqual((await log(page)).at(-1), ['close', false, false, value], id));
        assert.equal(await isShown(page, 'd'), false, id);
      }
      // Enter in a field presses the first submit button.
      await page.evaluate(() => document.getElementById('d').showModal());
      await page.locator('#i').click();
      await page.keyboard.press('Enter');
      await eventually(async () => assert.deepEqual((await log(page)).at(-1), ['close', false, false, 'nativo']));
      // No `cancel`: the user answered.
      assert.deepEqual(new Set((await log(page)).map(([type]) => type)), new Set(['close']));
      assert.equal(await page.evaluate(() => location.pathname), '/');
    });

    test('el envío se puede impedir desde cualquier parte, y la validación manda', async () => {
      const page = await mount(
        openLab,
        `<misty-dialog id="d" heading="Hola"><form id="f" method="dialog"><misty-input id="i" required></misty-input>
          <button id="b" value="ok">Enviar</button></form></misty-dialog>`,
      );
      await page.evaluate(() => {
        document.getElementById('d').showModal();
        // As React does: its handlers run far above the form.
        document.addEventListener('submit', (e) => window.block && e.preventDefault());
        document.getElementById('f').addEventListener('submit', (e) => window.halt && e.stopPropagation());
      });
      await page.click('#b');
      assert.equal(await get(page, 'd', 'open'), true, 'inválido');
      await page.locator('#i').pressSequentially('x');
      await page.evaluate(() => (window.block = true));
      await page.click('#b');
      await page.waitForTimeout(50);
      assert.equal(await get(page, 'd', 'open'), true, 'impedido');
      await page.evaluate(() => Object.assign(window, { block: false, halt: true }));
      await page.click('#b');
      await eventually(async () => assert.deepEqual([await get(page, 'd', 'open'), await get(page, 'd', 'returnValue')], [false, 'ok']));
    });

    test('un <dialog> nativo o un `misty-dialog` alrededor no se cierran con él', async () => {
      const inner = '<form method="dialog"><button id="b" value="ok">Vale</button></form>';
      const page = await mount(
        openLab,
        `<dialog id="native"><misty-dialog id="outer" heading="Fuera"><misty-dialog id="d" heading="Dentro">${inner}</misty-dialog></misty-dialog></dialog>`,
      );
      await page.evaluate(() => ['native', 'outer', 'd'].forEach((id) => document.getElementById(id).showModal()));
      const open = () => page.evaluate(() => ['native', 'outer', 'd'].map((id) => document.getElementById(id).open));
      assert.deepEqual(await open(), [true, true, true]);
      await page.click('#b');
      assert.deepEqual(await open(), [true, true, false]);
      assert.equal(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
      await page.keyboard.press('Escape');
      await eventually(async () => assert.deepEqual(await open(), [true, false, false]));
      assert.equal(await page.evaluate(() => document.documentElement.style.overflow), '');
    });

    test('si el contenido es más alto que la ventana, se desplaza dentro y las acciones siguen a la vista', async () => {
      const page = await mount(
        openLab,
        `<misty-dialog id="d" heading="Hola"><div style="height: 2000px">Alto</div><misty-button id="b" slot="footer">Vale</misty-button></misty-dialog>
          <misty-dialog id="s" heading="Hola"><p>Corto</p></misty-dialog>`,
      );
      await page.evaluate(() => document.getElementById('d').showModal());
      const read = (id) =>
        page.evaluate((i) => {
          const root = document.getElementById(i).shadowRoot;
          const body = root.querySelector('.body');
          const box = root.querySelector('dialog').getBoundingClientRect();
          return { top: box.top, bottom: box.bottom, height: innerHeight, scrolls: body.scrollHeight > body.clientHeight, tabindex: body.tabIndex, scrollTop: body.scrollTop };
        }, id);
      await eventually(async () => assert.equal((await read('d')).tabindex, 0));
      const tall = await read('d');
      assert.ok(tall.top >= 0 && tall.bottom <= tall.height && tall.scrolls, JSON.stringify(tall));
      const button = await page.locator('#b').boundingBox();
      assert.ok(button.y + button.height <= tall.bottom);
      // The focus is in the body, so the keyboard scrolls it from the start.
      await page.keyboard.press('PageDown');
      await eventually(async () => assert.ok((await read('d')).scrollTop > 0));
      await page.evaluate(() => (document.getElementById('d').close(), document.getElementById('s').showModal()));
      await page.waitForTimeout(100);
      const short = await read('s');
      assert.deepEqual([short.scrolls, short.tabindex], [false, -1]);
    });

    test('su nombre es el título visible o `aria-label`', async () => {
      const page = await mount(
        openLab,
        '<misty-dialog id="d" heading="Título">Texto</misty-dialog><misty-dialog id="a" heading="Título" aria-label="Propio">Texto</misty-dialog>',
      );
      for (const [id, name] of [['d', 'Título'], ['a', 'Propio']]) {
        await page.evaluate((i) => document.getElementById(i).showModal(), id);
        assert.equal(await page.getByRole('dialog', { name, exact: true }).count(), 1);
        assert.equal(await page.getByRole('heading', { name: 'Título' }).isVisible(), true);
        if (engine === 'chromium') {
          const session = await page.context().newCDPSession(page);
          const { nodes } = await session.send('Accessibility.getFullAXTree');
          const dialog = nodes.find((n) => n.role?.value === 'dialog');
          assert.deepEqual([dialog.name.value, dialog.properties.find((p) => p.name === 'modal')?.value.value], [name, true]);
        }
        await page.evaluate((i) => document.getElementById(i).close(), id);
      }
    });

    test('dentro de una superficie conserva su cristal, y su contenido cuenta como anidado', async () => {
      const inside = '<misty-surface class="in">x</misty-surface>';
      const page = await mount(
        openLab,
        `<misty-dialog id="d" heading="Hola">${inside}</misty-dialog><misty-surface><misty-dialog id="n" heading="Hola">${inside}</misty-dialog></misty-surface>`,
      );
      const styles = await page.evaluate(() =>
        ['d', 'n'].map((id) => {
          const el = document.getElementById(id);
          const read = (node) => {
            const style = getComputedStyle(node);
            return [style.backgroundColor, style.backdropFilter || style.webkitBackdropFilter];
          };
          return [read(el.shadowRoot.querySelector('dialog')), read(el.querySelector('.in').shadowRoot.querySelector('.glass'))];
        }),
      );
      assert.deepEqual(styles[1], styles[0]);
      assert.match(styles[0][0][1], /blur/);
      assert.equal(styles[0][1][1], 'none');
    });

    test('un `misty-select` dentro: la lista queda encima y Escape cierra solo la lista', async () => {
      const page = await mount(openLab, `<misty-dialog id="d" heading="Hola"><misty-select id="s">${OPTIONS}</misty-select></misty-dialog>`);
      await recordEvents(page, 'd');
      await page.evaluate(() => document.getElementById('d').showModal());
      await combobox(page, 's').click();
      const { list } = await boxes(page, 's');
      const onTop = await page.evaluate(
        ([x, y]) => {
          const el = document.elementFromPoint(x, y);
          return el?.shadowRoot?.elementFromPoint(x, y)?.closest('.list') !== null && el?.id === 's';
        },
        [list.left + list.width / 2, list.top + list.height / 2],
      );
      assert.equal(onTop, true);
      assertInside(await boxes(page, 's'));
      await page.keyboard.press('Escape');
      assert.deepEqual([await isExpanded(page, 's'), await isShown(page, 'd'), await log(page)], [false, true, []]);
      assert.equal(await focusedId(page), 's');
      await page.keyboard.press('Escape');
      await eventually(async () => assert.equal(await isShown(page, 'd'), false));
      // Closing the dialog with the list open closes both.
      await page.evaluate(() => document.getElementById('d').showModal());
      await combobox(page, 's').click();
      await page.evaluate(() => document.getElementById('d').close());
      await page.evaluate(() => document.getElementById('d').showModal());
      await eventually(async () => assert.equal(await isExpanded(page, 's'), false));
    });

    test('en el móvil ocupa el ancho, abajo, y las acciones se lo reparten', async () => {
      const page = await openLab();
      await page.click('[data-opens="dialog-confirm"]');
      const [dialog, cancel, remove] = await page.evaluate(() => {
        const el = document.getElementById('dialog-confirm');
        return [el.shadowRoot.querySelector('dialog'), ...el.querySelectorAll('misty-button')].map((node) => node.getBoundingClientRect().toJSON());
      });
      assert.deepEqual([dialog.left, dialog.width, dialog.bottom], [8, 374, 692]);
      assert.ok(Math.abs(cancel.width - remove.width) < 1 && cancel.top === remove.top && cancel.width > 120);
      await page.locator('#dialog-confirm misty-button[value=delete]').click();
      await eventually(async () => assert.equal(await page.innerText('#dialog-output'), 'returnValue = "delete"'));
    });

    test('el laboratorio traduce también las opciones y los diálogos', async () => {
      const page = await openLab();
      await page.evaluate(() => document.querySelector('[data-lang="en"]').click());
      await page.evaluate(() => Promise.all([...document.querySelectorAll('misty-select')].map((el) => el.updateComplete)));
      const select = page.locator('#seleccion misty-select').nth(1);
      assert.equal(await select.getByRole('combobox', { name: 'Backup' }).innerText(), 'Every day');
      await select.getByRole('combobox').click();
      assert.deepEqual(await select.getByRole('option').allInnerTexts(), ['Every hour', 'Every day', 'Every week', 'Every month', 'In real time']);
      await page.keyboard.press('Escape');
      await page.click('[data-opens="dialog-form"]');
      await page.getByRole('dialog', { name: 'New project' }).getByRole('button', { name: 'Close', exact: true }).click();
      assert.deepEqual(page.errors, []);
    });
  });
}

describe('propuesta B · alto contraste', PARALLEL, () => {
  const openLab = useLab('chromium');

  test('se ven el foco, la opción activa y los bordes de lo que flota', async () => {
    const page = await mount(
      openLab,
      `<misty-select id="s">${OPTIONS}</misty-select><misty-dialog id="d" heading="Hola">Texto</misty-dialog>`,
      { forcedColors: 'active' },
    );
    const style = (id, selector, name) =>
      page.evaluate(([i, s, n]) => getComputedStyle(document.getElementById(i).shadowRoot.querySelector(s))[n], [id, selector, name]);
    await combobox(page, 's').focus();
    await page.keyboard.press('Enter');
    assert.equal(await style('s', '.wrap', 'outline').then((o) => /solid 3px/.test(o)), true);
    assert.notEqual(await style('s', '.option.active', 'backgroundColor'), await style('s', '.option:not(.active)', 'backgroundColor'));
    assert.notEqual(await style('s', '.list', 'borderColor'), await style('s', '.list', 'backgroundColor'));
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.getElementById('d').showModal());
    assert.notEqual(await style('d', 'dialog', 'borderColor'), await style('d', 'dialog', 'backgroundColor'));
  });
});
