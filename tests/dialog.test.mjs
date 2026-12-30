/** `misty-dialog` se comporta como un `<dialog>` modal: foco, Escape, formularios, desplazamiento y teclado del teléfono. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ENGINES, PARALLEL, eventually, keyboard, mount, useLab } from './helpers.mjs';

const OPTIONS = `<option value="a">Álava</option><option value="b" disabled>Badajoz</option><option value="c">Cádiz</option>
  <option value="n">New York</option><option value="m">Madrid</option><option value="o">Málaga</option>`;
const get = (page, id, name) => page.evaluate(([i, n]) => document.getElementById(i)[n], [id, name]);
const combobox = (page, id) => page.locator(`#${id}`).getByRole('combobox');
const isExpanded = async (page, id) => (await combobox(page, id).getAttribute('aria-expanded')) === 'true';
/** Text of the option the keyboard is on, as announced, or `null` with the list closed. */
const active = (page, id) =>
  page.evaluate((i) => {
    const root = document.getElementById(i).shadowRoot;
    const option = root.getElementById(root.querySelector('[role=combobox]').getAttribute('aria-activedescendant'));
    return option && option.innerText.trim();
  }, id);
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

    test('con el teclado del teléfono queda encima, y el campo en uso sigue a la vista', async () => {
      const fields = Array.from({ length: 6 }, (_, i) => `<misty-input id="i${i}" label="Campo ${i}"></misty-input>`).join('');
      const page = await mount(
        openLab,
        `<misty-dialog id="d" heading="Hola">${fields}<misty-button slot="footer" id="ok">Guardar</misty-button></misty-dialog>`,
      );
      await page.evaluate(() => document.getElementById('d').showModal());
      await page.evaluate(() => document.getElementById('i5').focus());
      const layout = () =>
        page.evaluate(() => {
          const root = document.getElementById('d').shadowRoot;
          const box = (el) => el.getBoundingClientRect().toJSON();
          return { dialog: box(root.querySelector('dialog')), body: box(root.querySelector('.body')), field: box(document.getElementById('i5')), button: box(document.getElementById('ok')) };
        });
      const before = await layout();
      assert.equal(before.dialog.bottom, 692);

      await keyboard(page, { height: 340 });
      await eventually(async () => {
        const { dialog, body, field, button } = await layout();
        assert.ok(dialog.top >= 0 && dialog.bottom <= 340 && button.bottom <= dialog.bottom, JSON.stringify(dialog));
        assert.ok(field.top >= body.top && field.bottom <= body.bottom, JSON.stringify({ field, body }));
      });

      // Safari also moves the view by itself.
      await keyboard(page, { height: 340, offsetTop: 200 });
      const moved = await layout();
      assert.ok(moved.dialog.top >= 200 && moved.dialog.bottom <= 540, JSON.stringify(moved.dialog));

      // Zoomed in, the visual viewport is just the part the user looks at.
      await keyboard(page, { height: 340, offsetTop: 200, scale: 2 });
      await eventually(async () => assert.deepEqual((await layout()).dialog, before.dialog));
      await keyboard(page, { height: 700 });
      await eventually(async () => assert.deepEqual((await layout()).dialog, before.dialog));
    });

    test('abierto con el teclado ya desplegado, aparece encima', async () => {
      const page = await openLab();
      await keyboard(page, { height: 380 });
      await page.evaluate(() => document.getElementById('dialog-form').showModal());
      const bottom = await page.evaluate(() => document.getElementById('dialog-form').shadowRoot.querySelector('dialog').getBoundingClientRect().bottom);
      assert.ok(bottom <= 380, `${bottom}`);
    });
  });
}

describe('diálogo · alto contraste', PARALLEL, () => {
  const openLab = useLab('chromium');

  test('se ve el borde del diálogo', async () => {
    const page = await mount(openLab, '<misty-dialog id="d" heading="Hola">Texto</misty-dialog>', { forcedColors: 'active' });
    await page.evaluate(() => document.getElementById('d').showModal());
    const [border, background] = await page.evaluate(() => {
      const { borderColor, backgroundColor } = getComputedStyle(document.getElementById('d').shadowRoot.querySelector('dialog'));
      return [borderColor, backgroundColor];
    });
    assert.notEqual(border, background);
  });
});
