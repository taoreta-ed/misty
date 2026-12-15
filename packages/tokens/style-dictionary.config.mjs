import StyleDictionary from 'style-dictionary';

/**
 * Light theme is the default (`:root`) and can also be scoped with `[data-theme="light"]`.
 * A future dark theme only needs `src/themes/dark.json` + one more file entry with
 * `selector: '[data-theme="dark"]'` that overrides the semantic layer.
 */
const config = {
  source: ['src/**/*.json'],
  usesDtcg: true,
  log: { verbosity: 'default' },
  platforms: {
    css: {
      transformGroup: 'css',
      prefix: 'misty',
      buildPath: 'dist/',
      files: [
        {
          destination: 'css/tokens.css',
          format: 'css/variables',
          options: {
            outputReferences: true,
            selector: ':root, [data-theme="light"]',
          },
        },
      ],
    },
    json: {
      transformGroup: 'js',
      buildPath: 'dist/',
      files: [
        {
          destination: 'json/tokens.json',
          format: 'json/flat',
        },
      ],
    },
    // Phase 4: register a `rust` platform + custom format here to emit `dist/rust/tokens.rs`
    // (e.g. `pub const IRIS_6: Color = rgb(0x5B5CE6);`) for iced / GPUI / Slint.
  },
};

const sd = new StyleDictionary(config);
await sd.buildAllPlatforms();
