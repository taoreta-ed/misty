/** Empaqueta los dos paquetes como al publicar y los usa desde un proyecto TypeScript estricto. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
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
import { initTheme, themeScript } from '@misty-ds/tokens/theme';
import { generatePalette } from '@misty-ds/tokens/palette';
const button: MistyButton = document.createElement('misty-button');
button.variant = 'glass';
button.href = '/x';
button.focus();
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
const BAD = `
import '@misty-ds/web';
import '@misty-ds/web/backdrop';
import { initTheme } from '@misty-ds/tokens/theme';
document.createElement('misty-button').variant = 'glas';
document.createElement('misty-backdrop').scene = 'skyy';
document.createElement('misty-dialog').size = 'xl';
initTheme().theme = 'dark';
`;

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

  test('los tipos rechazan variantes y escenas que no existen, y asignar el tema', async () => {
    const output = await check('bad.ts', MODES[0]);
    assert.match(output, /'"glas"'/);
    assert.match(output, /'"skyy"'/);
    assert.match(output, /'"xl"'/);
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
});
