import { readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

/**
 * Two builds share the primitive + semantic layers:
 * - light: the default (`:root`), can also be scoped with `[data-theme="light"]`.
 * - dark: `src/themes/dark.json` overrides the semantic layer under `[data-theme="dark"]`.
 *
 * Both end up in a single dist/css/tokens.css; JSON stays one file per theme.
 */
const BASE = ['src/primitive/**/*.json', 'src/semantic/**/*.json'];

/**
 * Groups shared by every theme (unless dark.json overrides one). Everything else is emitted again in the dark
 * block, even when its value is not overridden: a custom property such as
 * `--misty-surface-2` resolves its `var()`s where it is declared, so a dark subtree
 * would otherwise inherit surfaces already computed with the light tint.
 */
const THEME_AGNOSTIC = new Set(['color', 'space', 'radius', 'font', 'motion', 'badge']);

StyleDictionary.registerFormat({
  name: 'misty/theme',
  format: async (args) => {
    const css = await StyleDictionary.hooks.formats['css/variables'](args);
    // `color-scheme` themes native UI: range inputs, color pickers, scrollbars. `only` asks browsers
    // that darken light pages by themselves not to: they would recolor the glass but not the backdrop.
    return css.replace('{\n', `{\n  color-scheme: ${args.options.colorScheme};\n`);
  },
});

const themeConfig = ({ name, colorScheme, selector, cssFile, jsonFile, filter, ...sources }) => ({
  ...sources,
  usesDtcg: true,
  // The dark block intentionally keeps var() references to palette tokens that only the
  // light block declares (live accents depend on it), which Style Dictionary warns about.
  log: { verbosity: 'default', warnings: name === 'dark' ? 'disabled' : 'warn' },
  platforms: {
    css: {
      transformGroup: 'css',
      prefix: 'misty',
      buildPath: 'dist/',
      files: [
        {
          destination: cssFile,
          format: 'misty/theme',
          filter,
          options: { outputReferences: true, selector, colorScheme },
        },
      ],
    },
    json: {
      transformGroup: 'js',
      buildPath: 'dist/',
      files: [{ destination: jsonFile, format: 'json/flat' }],
    },
    // Phase 4: register a `rust` platform + custom format here to emit `dist/rust/tokens.rs`
    // (e.g. `pub const IRIS_6: Color = rgb(0x5B5CE6);`) for iced / GPUI / Slint.
  },
});

const light = new StyleDictionary(
  themeConfig({
    name: 'light',
    colorScheme: 'only light',
    source: BASE,
    selector: ':root, [data-theme="light"]',
    cssFile: 'css/tokens.css',
    jsonFile: 'json/tokens.json',
  }),
);

const dark = new StyleDictionary(
  themeConfig({
    name: 'dark',
    colorScheme: 'dark',
    include: BASE,
    source: ['src/themes/dark.json'],
    selector: '[data-theme="dark"]',
    cssFile: 'css/dark.tmp.css',
    jsonFile: 'json/tokens.dark.json',
    filter: (token) => token.isSource || !THEME_AGNOSTIC.has(token.path[0]),
  }),
);

await light.buildAllPlatforms();
await dark.buildAllPlatforms();

// Merge both themes so `@misty-ds/tokens/css` stays a single import.
const dist = (file) => fileURLToPath(new URL(`dist/css/${file}`, import.meta.url));
const darkCss = (await readFile(dist('dark.tmp.css'), 'utf8')).replace(/^\/\*\*[\s\S]*?\*\/\s*/, '');
await writeFile(dist('tokens.css'), `${await readFile(dist('tokens.css'), 'utf8')}\n${darkCss}`);
await rm(dist('dark.tmp.css'));
