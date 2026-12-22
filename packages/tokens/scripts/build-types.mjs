/** Generates types/ from the JSDoc of theme.js and lib/palette.mjs. Not versioned: it runs in `prepack`. */
import { execFileSync } from 'node:child_process';
import { rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const file = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

await rm(file('types'), { recursive: true, force: true });
execFileSync(file('node_modules/.bin/tsc'), ['-p', 'tsconfig.json'], { cwd: file('.'), stdio: 'inherit' });
// Lets TypeScript accept `import '@misty-ds/tokens/css'`, which exports nothing.
await writeFile(file('types/css.d.ts'), 'export {};\n');
console.log('✔ types for theme and palette');
