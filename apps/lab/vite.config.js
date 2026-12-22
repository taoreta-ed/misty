import { defineConfig } from 'vite';
import { themeScript } from '@misty-ds/tokens/theme';
import { THEME_STORAGE_KEY } from './src/theme-key.js';

/** Sets the theme before first paint. */
const inlineTheme = {
  name: 'misty-inline-theme',
  transformIndexHtml: () => [
    { tag: 'script', children: themeScript({ storageKey: THEME_STORAGE_KEY }), injectTo: 'head' },
  ],
};

export default defineConfig({
  plugins: [inlineTheme],
  server: {
    port: 5173,
  },
});
