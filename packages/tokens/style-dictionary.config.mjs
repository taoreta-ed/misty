import StyleDictionary from 'style-dictionary';

const config = {
  source: ['src/**/*.json'],
  usesDtcg: true,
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
    // Future Phase: Register a `rust` platform here to generate `dist/rust/tokens.rs`
    // (e.g., pub const GLASS_OPACITY_BASE: f32 = ...; for iced / GPUI / Slint).
  },
};

const sd = new StyleDictionary(config);
await sd.buildAllPlatforms();
