/**
 * Generates everything editors use for autocompletion, from the JSDoc in src/:
 * - types/                 TypeScript declarations, including HTMLElementTagNameMap
 * - custom-elements.json   Custom Elements Manifest
 * - html-custom-data.json  tags and attributes for HTML in VS Code (`html.customData` setting)
 * None of it is versioned: it runs in `prepack`.
 */
import { execFileSync } from 'node:child_process';
import { appendFile, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const file = (path) => fileURLToPath(new URL(path, root));
const run = (bin, ...args) => execFileSync(file(`node_modules/.bin/${bin}`), args, { cwd: file('.'), stdio: 'inherit' });

/** TypeScript does not know that members starting with `_` are private: without this, editors suggest them. */
async function removePrivate(path) {
  const text = await readFile(path, 'utf8');
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const isPrivate = (member) => member.name?.getText(source).startsWith('_');
  const members = source.statements.filter(ts.isClassDeclaration).flatMap(({ members }) => members.filter(isPrivate));
  // From the end, so the positions of the rest stay valid. The full start includes the comment of the member.
  const result = members.reduceRight((rest, member) => rest.slice(0, member.getFullStart()) + rest.slice(member.end), text);
  await writeFile(path, result);
}

await rm(file('types'), { recursive: true, force: true });
run('tsc', '-p', 'tsconfig.json');
for (const path of await readdir(file('types'), { recursive: true })) if (path.endsWith('.d.ts')) await removePrivate(file(`types/${path}`));
run('cem', 'analyze', '--config', 'custom-elements-manifest.config.mjs');

const manifest = JSON.parse(await readFile(file('custom-elements.json'), 'utf8'));
const elements = manifest.modules
  .flatMap((module) => module.declarations ?? [])
  .filter((declaration) => declaration.tagName)
  .sort((a, b) => a.tagName.localeCompare(b.tagName));

/* ---------- querySelector('misty-button') and createElement('misty-button') return the right class ---------- */

const tagMap = (items) => `
declare global {
  interface HTMLElementTagNameMap {
${items.map(({ tagName, name }) => `    '${tagName}': ${name};`).join('\n')}
  }
}
`;
const isBackdrop = ({ tagName }) => tagName === 'misty-backdrop';
await appendFile(file('types/index.d.ts'), tagMap(elements.filter((element) => !isBackdrop(element))));
await appendFile(file('types/backdrop.d.ts'), tagMap(elements.filter(isBackdrop)));

/* ---------- VS Code ---------- */

/** `'sm' | 'md'` → [{ name: 'sm' }, { name: 'md' }] */
const literals = (type = '') => [...type.matchAll(/'([^']+)'/g)].map(([, name]) => ({ name }));

const tags = elements.map(({ tagName, description, attributes = [] }) => ({
  name: tagName,
  description,
  attributes: attributes.map(({ name, description: text, type }) => {
    const values = literals(type?.text);
    return {
      name,
      ...(text && { description: text }),
      ...(type?.text === 'boolean' && { valueSet: 'v' }),
      ...(values.length && { values }),
    };
  }),
}));
await writeFile(file('html-custom-data.json'), `${JSON.stringify({ version: 1.1, tags }, null, 2)}\n`);

console.log(`✔ types for ${elements.map(({ tagName }) => tagName).join(', ')}`);
