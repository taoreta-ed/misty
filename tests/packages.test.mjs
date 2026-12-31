/** Empaqueta los dos paquetes como al publicar y los usa desde un proyecto TypeScript estricto. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));

const GOOD = `
import '@misty-ds/tokens/css';
import '@misty-ds/tokens/fonts';
import '@misty-ds/web';
import '@misty-ds/web/backdrop';
import { MistyButton } from '@misty-ds/web/components/misty-button.js';
import { MistyBadge } from '@misty-ds/web/components/misty-badge';
import { MistyCheckable, focusRing } from '@misty-ds/web/base';
import { initTheme, themeScript } from '@misty-ds/tokens/theme';
import { generatePalette } from '@misty-ds/tokens/palette';
const button: MistyButton = document.createElement('misty-button');
button.variant = 'glass';
button.href = '/x';
button.focus();
document.createElement('misty-badge').tone = 'danger';
class Star extends MistyCheckable {
  static styles = [focusRing];
  protected onUserToggle() {
    if (!this.isDisabled) this.internals.ariaChecked = this.accessibleName;
  }
}
new Star().toggle();
const select = document.createElement('misty-select');
select.value = 'eu';
const dialog = document.createElement('misty-dialog');
dialog.size = 'sm';
dialog.showModal();
dialog.close(select.value);
const field = document.createElement('misty-input');
field.readOnly = field.validity.valid;
field.maxLength = 10;
document.querySelector('misty-backdrop')!.scene = 'pixel';
const theme = initTheme({ storageKey: 'a', onChange: (name) => name === 'dark' });
if (!theme.forced) theme.toggle();
export const texts: string[] = [new MistyBadge().localName, themeScript(), ...generatePalette('#5B5CE6')];
`;
/** Todo lo que se publica y se puede usar desde fuera. Ver docs/api.md. */
const API = join(ROOT, 'tests/api.txt');

const BAD = `
import '@misty-ds/web';
import '@misty-ds/web/backdrop';
import { initTheme } from '@misty-ds/tokens/theme';
document.createElement('misty-button').variant = 'glas';
document.createElement('misty-backdrop').scene = 'skyy';
document.createElement('misty-badge').tone = 'plain';
document.createElement('misty-input').internals;
document.createElement('misty-button')._ripple;
document.createElement('misty-dialog').size = 'xl';
initTheme().theme = 'dark';
`;

/** La API en texto, con una línea por elemento para que el diff diga qué cambió. */
async function describeApi(scope) {
  const read = (path) => readFile(join(scope, path), 'utf8');
  const json = async (path) => JSON.parse(await read(path));
  const sorted = (lines) => [...lines].sort((a, b) => (a < b ? -1 : 1));
  const { modules } = await json('web/custom-elements.json');

  const entries = [];
  for (const name of ['tokens', 'web']) {
    for (const [entry, target] of Object.entries((await json(`${name}/package.json`)).exports)) {
      const file = (target.default ?? target).replace('./', '');
      let names = [];
      if (name === 'web') {
        const { exports = [] } = modules.find(({ path }) => path === file) ?? {};
        names = exports.filter(({ kind }) => kind === 'js').map((item) => item.name);
      } else if (file.endsWith('.js')) names = Object.keys(await import(pathToFileURL(join(scope, name, file))));
      entries.push([`@misty-ds/${name}${entry.slice(1)}`, sorted(names).join(', ')].filter(Boolean).join(': '));
    }
  }

  const value = ({ type, default: initial }) => `${type ? `: ${type.text}` : ''}${initial ? ` = ${initial}` : ''}`;
  const elements = modules
    .flatMap(({ declarations = [] }) => declarations)
    .filter(({ tagName }) => tagName)
    .map(({ tagName, attributes = [], members = [], events = [], slots = [], cssParts = [] }) => {
      const reflected = new Set(members.filter(({ reflects }) => reflects).map(({ name }) => name));
      return [
        `<${tagName}>`,
        ...sorted(
          attributes.map((item) => {
            const property = item.fieldName && item.fieldName !== item.name ? ` (${item.fieldName})` : '';
            return `  atributo ${item.name}${property}${value(item)}${reflected.has(item.fieldName) ? ' · reflejado' : ''}`;
          }),
        ),
        ...sorted(
          members
            .filter(({ kind, attribute }) => kind === 'field' && !attribute)
            .map((item) => `  propiedad ${item.name}${value(item)}${item.readonly ? ' · solo lectura' : ''}`),
        ),
        ...sorted(
          members
            .filter(({ kind }) => kind === 'method')
            .map(({ name, parameters = [] }) => {
              const list = parameters.map((item) => `${item.name}${item.optional ? '?' : ''}${value(item)}`);
              return `  método ${name}(${list.join(', ')})`;
            }),
        ),
        ...sorted(events.map(({ name }) => `  evento ${name}`)),
        ...sorted(slots.map(({ name }) => `  slot ${name || '(por defecto)'}`)),
        ...sorted(cssParts.map(({ name }) => `  part ${name}`)),
      ].join('\n');
    });

  const types = (await read('tokens/types/theme.d.ts')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\n/gm, '').trim();

  // La paleta de base (`--misty-color-*`) es interna.
  const css = await read('tokens/dist/css/tokens.css');
  const variables = new Set([...css.matchAll(/^\s*(--misty-[\w-]+):/gm)].map(([, name]) => name));
  const keys = new Map();
  for (const theme of ['tokens', 'tokens.dark']) {
    for (const key of Object.keys(await json(`tokens/dist/json/${theme}.json`))) keys.set(key.toLowerCase(), key);
  }
  const tokens = [...variables]
    .filter((name) => !name.startsWith('--misty-color-'))
    .map((name) => `${name} · ${keys.get(name.replace('--misty', '').replaceAll('-', '')) ?? 'FALTA EN EL JSON'}`);

  const sections = {
    Entradas: sorted(entries),
    Componentes: sorted(elements),
    '@misty-ds/tokens/theme': [types],
    'Tokens (variable CSS · clave JSON)': sorted(tokens),
  };
  return Object.entries(sections)
    .map(([title, lines]) => `# ${title}\n\n${lines.join(title === 'Componentes' ? '\n\n' : '\n')}\n`)
    .join('\n');
}

describe('paquetes', () => {
  let dir;

  before(async () => {
    dir = await mkdtemp(join(tmpdir(), 'misty-'));
    await Promise.all(
      ['tokens', 'web'].map(async (name) => {
        const tarballs = join(dir, 'tgz', name);
        const target = join(dir, 'node_modules/@misty-ds', name);
        await Promise.all([mkdir(tarballs, { recursive: true }), mkdir(target, { recursive: true })]);
        await run('pnpm', ['pack', '--pack-destination', tarballs], { cwd: join(ROOT, 'packages', name) });
        const [tarball] = await readdir(tarballs);
        await run('tar', ['-xzf', join(tarballs, tarball), '-C', target, '--strip-components=1']);
      }),
    );
    await symlink(await realpath(join(ROOT, 'packages/web/node_modules/lit')), join(dir, 'node_modules/lit'));
    await writeFile(join(dir, 'package.json'), '{ "type": "module" }');
    await writeFile(join(dir, 'good.ts'), GOOD);
    await writeFile(join(dir, 'bad.ts'), BAD);
  });
  after(() => dir && rm(dir, { recursive: true, force: true }));

  const check = (file, mode) =>
    run(
      join(ROOT, 'packages/web/node_modules/.bin/tsc'),
      ['--noEmit', '--strict', '--target', 'es2022', '--lib', 'es2023,dom,dom.iterable', ...mode, file],
      { cwd: dir },
    ).then(
      () => '',
      (error) => error.stdout || error.message,
    );
  const MODES = [
    ['--module', 'nodenext'],
    ['--module', 'esnext', '--moduleResolution', 'bundler'],
  ];

  test('los tipos aceptan un uso correcto', async () => {
    assert.deepEqual(await Promise.all(MODES.map((mode) => check('good.ts', mode))), ['', '']);
  });

  test('los tipos rechazan valores que no existen, lo interno y asignar el tema', async () => {
    const output = await check('bad.ts', MODES[0]);
    assert.match(output, /'"glas"'/);
    assert.match(output, /'"skyy"'/);
    assert.match(output, /'"xl"'/);
    assert.match(output, /'"plain"'/);
    assert.match(output, /'internals' is protected/);
    assert.match(output, /'_ripple' does not exist/);
    assert.match(output, /'theme' because it is a read-only property/);
  });

  test('incluyen lo que anuncia el README', async () => {
    const files = await Promise.all(['tokens', 'web'].map((name) => readdir(join(dir, 'node_modules/@misty-ds', name))));
    for (const list of files) assert.ok(['CHANGELOG.md', 'README.md', 'LICENSE', 'types'].every((f) => list.includes(f)));
    assert.ok(['custom-elements.json', 'html-custom-data.json'].every((f) => files[1].includes(f)));
  });

  test('custom-elements.json solo define elementos que existen', async () => {
    const { modules } = JSON.parse(await readFile(join(dir, 'node_modules/@misty-ds/web/custom-elements.json'), 'utf8'));
    const defined = modules.flatMap(({ exports = [] }) => exports).filter(({ kind }) => kind === 'custom-element-definition');
    assert.deepEqual(defined.map(({ name }) => name), ['misty-backdrop']);
    const tags = modules.flatMap(({ declarations = [] }) => declarations.map(({ tagName }) => tagName)).filter(Boolean);
    assert.equal(tags.length, 9);
  });

  test('la API pública es la de tests/api.txt', async () => {
    const api = await describeApi(join(dir, 'node_modules/@misty-ds'));
    if (process.env.UPDATE_API) await writeFile(API, api);
    const hint = 'La API pública cambió. Si es a propósito, ejecuta `UPDATE_API=1 pnpm test`, revisa el diff y anótalo en el changelog';
    assert.equal(api, await readFile(API, 'utf8'), hint);
  });
});
